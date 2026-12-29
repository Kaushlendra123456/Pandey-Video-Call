import httpStatus from "http-status";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { User } from "../models/user.model.js";
import { Meeting } from "../models/meeting.model.js";

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RULE = /^[A-Za-z0-9_]{3,20}$/;
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

const login = async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
    }

    try {
        const user = await User.findOne({ username });
        const isPasswordCorrect = user && await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid username or password" });
        }

        const token = crypto.randomBytes(20).toString("hex");
        user.token = token;
        await user.save();
        return res.status(httpStatus.OK).json({ token });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ message: "Something went wrong" });
    }
};

const register = async (req, res) => {
    const { name, email, username, password } = req.body;
    const fail = (status, message) => res.status(status).json({ message });

    if (![name, email, username, password].every((v) => typeof v === "string" && v.trim())) {
        return fail(400, "All fields are required");
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RULE.test(cleanEmail)) return fail(400, "Invalid email address");
    if (!USERNAME_RULE.test(username)) return fail(400, "Username: 3-20 letters, numbers or _ only");
    if (!PASSWORD_RULE.test(password)) {
        return fail(400, "Password needs 8+ characters with uppercase, lowercase, number and special character");
    }

    try {
        if (await User.findOne({ username })) return fail(409, "Username is already taken");
        if (await User.findOne({ email: cleanEmail })) return fail(409, "Email is already registered");

        const hashedPassword = await bcrypt.hash(password, 10);
        await User.create({ name: name.trim(), email: cleanEmail, username, password: hashedPassword });
        return res.status(httpStatus.CREATED).json({ message: "User Registered" });
    } catch (e) {
        if (e.code === 11000) return fail(409, "Username or email already exists");
        console.error(e);
        return fail(500, "Something went wrong");
    }
};

const getUserHistory = async (req, res) => {
    const { token } = req.query;

    try {
        const user = await User.findOne({ token });
        const meetings = await Meeting.find({ user_id: user.username });
        res.json(meetings);
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

const addToHistory = async (req, res) => {
    const { token, meeting_code } = req.body;

    try {
        const user = await User.findOne({ token });
        const newMeeting = new Meeting({ user_id: user.username, meetingCode: meeting_code });
        await newMeeting.save();
        res.status(httpStatus.CREATED).json({ message: "Added code to history" });
    } catch (e) {
        res.json({ message: `Something went wrong ${e}` });
    }
};

export { login, register, getUserHistory, addToHistory };