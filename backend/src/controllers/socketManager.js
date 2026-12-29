import { Server } from "socket.io";
import { User } from "../models/user.model.js";
import { MeetingCode } from "../models/meetingCode.model.js";

const rooms = new Map();
const waiting = new Map();

export const connectToSocket = (server) => {
    const io = new Server(server, { cors: { origin: "*", methods: ["GET", "POST"] } });

    io.on("connection", (socket) => {
        let code = null;
        let pending = false;
        const room = () => rooms.get(code);

        socket.on("join-call", async (data, reply) => {
            if (typeof reply !== "function" || code || pending) return;
            const wanted = String(data?.code || "");
            const name = String(data?.name || "").trim().slice(0, 30);
            if (!/^\d{5}$/.test(wanted) || !name) return reply({ error: "Invalid name or code" });

            pending = true;
            try {
                const meeting = await MeetingCode.findOne({ code: wanted, expiresAt: { $gt: new Date() } });
                if (!meeting) return reply({ error: "Invalid or expired meeting code" });

                const user = typeof data.token === "string" && data.token
                    ? await User.findOne({ token: data.token })
                    : null;
                const isOwner = !!user && meeting.owner.equals(user._id);

                if (!rooms.has(wanted) && !isOwner) {
                    socket.emit("waiting", "Meeting not started. Waiting for the host to start the meeting.");
                    await new Promise((resolve) => {
                        if (!waiting.has(wanted)) waiting.set(wanted, new Set());
                        waiting.get(wanted).add(resolve);
                        socket.once("disconnect", () => {
                            waiting.get(wanted)?.delete(resolve);
                            resolve();
                        });
                    });
                    if (socket.disconnected) return;
                    if (meeting.expiresAt <= new Date()) return reply({ error: "Meeting code has expired" });
                }
                if (socket.disconnected) return;

                const starting = !rooms.has(wanted);
                if (starting) rooms.set(wanted, { people: new Map(), chat: [] });
                code = wanted;
                const r = room();
                const peers = [...r.people.values()];
                const me = { id: socket.id, name, state: { audio: false, video: false, hand: false, screen: false } };
                r.people.set(socket.id, me);
                socket.join(code);
                socket.to(code).emit("peer-joined", me);
                reply({ peers, chat: r.chat });

                if (starting) {
                    waiting.get(code)?.forEach((resolve) => resolve());
                    waiting.delete(code);
                }
            } catch (e) {
                console.error(e);
                reply({ error: "Could not join. Try again." });
            } finally {
                pending = false;
            }
        });

        socket.on("signal", (to, data) => {
            if (room()?.people.has(to)) io.to(to).emit("signal", socket.id, data);
        });

        socket.on("state", (state, reply) => {
            const me = room()?.people.get(socket.id);
            if (!me || !state) return;
            const busy = state.screen && [...room().people.values()].some((p) => p.id !== socket.id && p.state.screen);
            me.state = { audio: !!state.audio, video: !!state.video, hand: !!state.hand, screen: !!state.screen && !busy };
            socket.to(code).emit("state", socket.id, me.state);
            if (typeof reply === "function") reply(!busy);
        });

        socket.on("chat", (text) => {
            const me = room()?.people.get(socket.id);
            const clean = String(text || "").trim().slice(0, 500);
            if (!me || !clean) return;
            const msg = { id: socket.id, name: me.name, text: clean };
            room().chat = [...room().chat, msg].slice(-100);
            io.to(code).emit("chat", msg);
        });

        socket.on("disconnect", () => {
            const r = room();
            if (!r) return;
            r.people.delete(socket.id);
            socket.to(code).emit("peer-left", socket.id);
            if (!r.people.size) rooms.delete(code);
        });
    });

    return io;
};