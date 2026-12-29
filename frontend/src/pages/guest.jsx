import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@mui/material";
import MeetingBox from "./MeetingBox";
import Shell from "./Shell";

const STEPS = [
    ["Enter the code", "Paste the code or link your host sent you."],
    ["Add your name", "Allow camera and microphone, then press Join now."],
    ["Take part", "Video, chat, screen share and raise hand are all open to guests."],
    ["Want to host?", "Creating or starting a meeting needs a free account."],
];

export default function GuestPage() {
    const navigate = useNavigate();

    return (
        <Shell title="Join a meeting" text="No account needed to join." steps={STEPS}
            actions={<Button component={Link} to="/auth" variant="outlined">Log in</Button>}>
            <MeetingBox canCreate={false} onEnter={(code) => navigate(`/${code}`)} />
        </Shell>
    );
}