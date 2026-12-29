import mongoose, { Schema } from "mongoose";

const meetingCodeSchema = new Schema({
    code: { type: String, required: true, unique: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, required: true, expires: 0 }
});

export const MeetingCode = mongoose.model("MeetingCode", meetingCodeSchema);