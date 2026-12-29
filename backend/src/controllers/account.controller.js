import { User } from "../models/user.model.js";

const findByToken = (req) => {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    return token ? User.findOne({ token }) : null;
};

export const getMe = async (req, res) => {
    try {
        const user = await findByToken(req);
        if (!user) return res.status(401).json({ message: "Please log in again" });
        res.json({ name: user.name, username: user.username, email: user.email });
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
};

export const logout = async (req, res) => {
    try {
        const user = await findByToken(req);
        if (user) {
            user.token = undefined;
            await user.save();
        }
        res.json({ message: "Logged out" });
    } catch (e) {
        res.status(500).json({ message: "Something went wrong" });
    }
};