import { Router } from "express";
import { addToHistory, getUserHistory, login, register } from "../controllers/user.controller.js";
import { getMe, logout } from "../controllers/account.controller.js";
import { createMeeting } from "../controllers/meetingCode.controller.js";

const router = Router();

router.route("/login").post(login);
router.route("/register").post(register);
router.route("/add_to_activity").post(addToHistory);
router.route("/get_all_activity").get(getUserHistory);
router.route("/get_me").get(getMe);
router.route("/logout").post(logout);
router.route("/create_meeting").post(createMeeting);

export default router;