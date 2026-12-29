import crypto from "crypto";
import { User } from "../models/user.model.js";
import { MeetingCode } from "../models/meetingCode.model.js";

export const createMeeting = async (req, res) => {
    try {
        const token = (req.headers.authorization || "").replace("Bearer ", "");
        const user = token ? await User.findOne({ token }) : null;
        if (!user) return res.status(401).json({ message: "Please log in again" });

        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        for (let i = 0; i < 10; i++) {
            try {
                const code = String(crypto.randomInt(10000, 100000));
                await MeetingCode.create({ code, owner: user._id, expiresAt });
                return res.status(201).json({ code, expiresAt });
            } catch (e) {
                if (e.code !== 11000) throw e; // duplicate code, try another
            }
        }
        res.status(503).json({ message: "No free code found. Try again." });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: "Something went wrong" });
    }
};