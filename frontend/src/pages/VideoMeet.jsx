import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import io from "socket.io-client";
import { IconButton, Badge, Button, TextField } from "@mui/material";
import { Mic, MicOff, Videocam, VideocamOff, ScreenShare, StopScreenShare, Chat, CallEnd, PanTool, Link as LinkIcon, Close } from "@mui/icons-material";
import server from "../environment";
import s from "../styles/videoComponent.module.css";

const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

function Tile({ name, stream, state, me, main }) {
    const ref = useRef();
    useEffect(() => { if (ref.current) ref.current.srcObject = stream || null; }, [stream]);
    const visible = state.video || state.screen;
    return (
        <div className={`${s.tile} ${main ? s.main : ""}`}>
            <video ref={ref} autoPlay playsInline muted={me}
                className={state.screen ? s.screen : me ? s.mirror : ""}
                style={{ visibility: visible ? "visible" : "hidden" }} />
            {!visible && <span className={s.avatar}>{name[0]?.toUpperCase()}</span>}
            <span className={s.label}>
                {state.hand && "✋ "}{name}{me && " (You)"} {!state.audio && <MicOff fontSize="inherit" />}
            </span>
        </div>
    );
}

export default function VideoMeet() {
    const { url: code } = useParams();
    const navigate = useNavigate();
    const [name, setName] = useState("");
    const [joined, setJoined] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [state, setState] = useState({ audio: false, video: false, hand: false, screen: false });
    const [peers, setPeers] = useState({});
    const [chat, setChat] = useState([]);
    const [panel, setPanel] = useState(false);
    const [unread, setUnread] = useState(0);
    const [text, setText] = useState("");

    const socket = useRef(null);
    const conns = useRef({});
    const local = useRef(new MediaStream());
    const screen = useRef(null);
    const stateRef = useRef(state);
    const panelRef = useRef(panel);
    panelRef.current = panel;

    const patchPeer = (id, data) => setPeers((all) => (all[id] ? { ...all, [id]: { ...all[id], ...data } } : all));
    const track = (kind) =>
        kind === "video" && screen.current
            ? screen.current.getVideoTracks()[0]
            : local.current.getTracks().find((t) => t.kind === kind) || null;

    const connect = (id) => {
        if (conns.current[id]) return conns.current[id];
        const pc = new RTCPeerConnection(ICE);
        const c = { pc, stream: new MediaStream(), queue: Promise.resolve() };
        pc.onicecandidate = (e) => e.candidate && socket.current.emit("signal", id, { ice: e.candidate });
        pc.ontrack = (e) => { c.stream.addTrack(e.track); patchPeer(id, { stream: c.stream }); };
        conns.current[id] = c;
        return c;
    };

    const handleSignal = async (id, data) => {
        const { pc } = conns.current[id];
        if (data.ice) return pc.addIceCandidate(data.ice);
        await pc.setRemoteDescription(data.sdp);
        if (data.sdp.type !== "offer") return;
        for (const t of pc.getTransceivers()) {
            t.direction = "sendrecv";
            await t.sender.replaceTrack(track(t.receiver.track.kind));
        }
        await pc.setLocalDescription(await pc.createAnswer());
        socket.current.emit("signal", id, { sdp: pc.localDescription });
    };

    const call = async (id) => {
        const { pc } = connect(id);
        for (const kind of ["audio", "video"]) {
            const t = pc.addTransceiver(kind, { direction: "sendrecv" });
            await t.sender.replaceTrack(track(kind));
        }
        await pc.setLocalDescription(await pc.createOffer());
        socket.current.emit("signal", id, { sdp: pc.localDescription });
    };

    const leave = () => {
        socket.current?.disconnect();
        Object.values(conns.current).forEach((c) => c.pc.close());
        conns.current = {};
        [local.current, screen.current].forEach((m) => m?.getTracks().forEach((t) => t.stop()));
        screen.current = null;
    };
    useEffect(() => () => leave(), []);

    const update = (patch, reply) => {
        stateRef.current = { ...stateRef.current, ...patch };
        setState(stateRef.current);
        socket.current?.emit("state", stateRef.current, reply);
    };

    const join = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        for (const kind of ["audio", "video"]) {
            try {
                const media = await navigator.mediaDevices.getUserMedia({ [kind]: true });
                local.current.addTrack(media.getTracks()[0]);
            } catch (err) { /* join without this device */ }
        }

        const io_ = io(server);
        socket.current = io_;
        io_.on("waiting", (message) => setError(message));
        io_.on("peer-joined", (p) => setPeers((all) => ({ ...all, [p.id]: p })));
        io_.on("signal", (id, data) => {
            const c = connect(id);
            c.queue = c.queue.then(() => handleSignal(id, data)).catch(console.error);
        });
        io_.on("state", (id, st) => patchPeer(id, { state: st }));
        io_.on("peer-left", (id) => {
            conns.current[id]?.pc.close();
            delete conns.current[id];
            setPeers((all) => { const next = { ...all }; delete next[id]; return next; });
        });
        io_.on("chat", (m) => {
            setChat((list) => [...list, m]);
            if (!panelRef.current) setUnread((n) => n + 1);
        });
        io_.on("disconnect", (reason) => {
            if (reason !== "io client disconnect") setError("Connection lost. Leave and join again.");
        });

        io_.emit("join-call", { code, name, token: localStorage.getItem("token") }, (res) => {
            setBusy(false);
            if (res.error) {
                leave();
                local.current = new MediaStream();
                return setError(res.error);
            }
            setError("");
            setPeers(Object.fromEntries(res.peers.map((p) => [p.id, p])));
            setChat(res.chat);
            setJoined(true);
            update({ audio: !!track("audio"), video: !!track("video") });
            res.peers.forEach((p) => call(p.id).catch(console.error));
        });
    };

    const toggle = (kind) => {
        const t = local.current.getTracks().find((x) => x.kind === kind);
        if (!t) return setError(`No ${kind === "audio" ? "microphone" : "camera"} access`);
        t.enabled = !t.enabled;
        update({ [kind]: t.enabled });
    };

    const replaceVideo = () =>
        Object.values(conns.current).forEach((c) => {
            const t = c.pc.getTransceivers().find((x) => x.receiver.track.kind === "video");
            t?.sender.replaceTrack(track("video"));
        });

    const stopPresenting = () => {
        screen.current?.getTracks().forEach((t) => t.stop());
        screen.current = null;
        replaceVideo();
        update({ screen: false });
    };

    const present = async () => {
        if (screen.current) return stopPresenting();
        try {
            const media = await navigator.mediaDevices.getDisplayMedia({ video: true });
            screen.current = media;
            media.getVideoTracks()[0].onended = stopPresenting;
            update({ screen: true }, (ok) => {
                if (!ok) { stopPresenting(); setError("Someone else is already presenting"); }
                else replaceVideo();
            });
        } catch (err) { /* user cancelled */ }
    };

    const send = (e) => {
        e.preventDefault();
        if (text.trim()) socket.current.emit("chat", text);
        setText("");
    };

    const invite = () =>
        navigator.clipboard.writeText(window.location.href).then(() => setError("Invite link copied"));

    if (!joined) {
        return (
            <form className={s.lobby} onSubmit={join}>
                <h2>Join meeting {code}</h2>
                <TextField label="Your name" value={name} onChange={(e) => setName(e.target.value)} />
                <Button type="submit" variant="contained" disabled={!name.trim() || busy}>{busy ? "Joining..." : "Join now"}</Button>
                <Button onClick={() => { leave(); navigate(localStorage.getItem("token") ? "/home" : "/guest"); }}>Back</Button>
                {error && <p role="alert">{error}</p>}
            </form>
        );
    }

    const tiles = [
        { id: "me", name, me: true, state, stream: state.screen ? screen.current : local.current },
        ...Object.values(peers),
    ];
    const presenter = tiles.find((t) => t.state.screen);
    const n = tiles.length;
    const grid = {
        "--c": n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4,
        "--cm": n <= 2 ? 1 : 2,
        "--o": Math.max(n - 1, 1),
    };

    return (
        <div className={s.meet}>
            {(error || presenter) && (
                <div className={s.banner}>
                    <span>{error || (presenter.me ? "You are presenting" : `${presenter.name} is presenting`)}</span>
                    {!error && presenter.me && <Button size="small" variant="contained" onClick={stopPresenting}>Stop presenting</Button>}
                    {error && <IconButton size="small" color="inherit" onClick={() => setError("")}><Close /></IconButton>}
                </div>
            )}
            <div className={s.body}>
                <div className={`${s.stage} ${presenter ? s.presenting : ""} ${presenter && n === 1 ? s.alone : ""}`} style={grid}>
                    {tiles.map((t) => (
                        <Tile key={t.id} name={t.name} me={t.me} state={t.state} stream={t.stream} main={presenter?.id === t.id} />
                    ))}
                </div>
                {panel && (
                    <aside className={s.chat}>
                        <header><b>Chat ({n} in call)</b><IconButton onClick={() => setPanel(false)}><Close /></IconButton></header>
                        <div className={s.messages}>
                            {!chat.length && <p>No messages yet</p>}
                            {chat.map((m, i) => <p key={i}><b>{m.name}</b><br />{m.text}</p>)}
                        </div>
                        <form onSubmit={send}>
                            <TextField size="small" fullWidth placeholder="Send a message" value={text} onChange={(e) => setText(e.target.value)} />
                            <Button type="submit" variant="contained">Send</Button>
                        </form>
                    </aside>
                )}
            </div>
            <div className={s.bar}>
                <IconButton aria-label="Microphone" className={state.audio ? "" : s.off} onClick={() => toggle("audio")}>{state.audio ? <Mic /> : <MicOff />}</IconButton>
                <IconButton aria-label="Camera" className={state.video ? "" : s.off} onClick={() => toggle("video")}>{state.video ? <Videocam /> : <VideocamOff />}</IconButton>
                {navigator.mediaDevices?.getDisplayMedia && (
                    <IconButton aria-label="Present screen" className={state.screen ? s.on : ""} disabled={presenter && !presenter.me} onClick={present}>
                        {state.screen ? <StopScreenShare /> : <ScreenShare />}
                    </IconButton>
                )}
                <IconButton aria-label="Raise hand" className={state.hand ? s.on : ""} onClick={() => update({ hand: !state.hand })}><PanTool /></IconButton>
                <IconButton aria-label="Copy invite link" onClick={invite}><LinkIcon /></IconButton>
                <IconButton aria-label="Chat" onClick={() => { setPanel(!panel); setUnread(0); }}>
                    <Badge badgeContent={unread} color="warning"><Chat /></Badge>
                </IconButton>
                <IconButton aria-label="Leave call" className={s.off} onClick={() => { leave(); navigate(localStorage.getItem("token") ? "/home" : "/"); }}><CallEnd /></IconButton>
            </div>
        </div>
    );
}