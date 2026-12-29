import React, { useState } from "react";
import { Button, TextField, Alert } from "@mui/material";
import { ContentCopy, Share, WhatsApp } from "@mui/icons-material";
import server from "../environment";

export default function MeetingBox({ onEnter, canCreate = true }) {
    const [code, setCode] = useState("");
    const [created, setCreated] = useState("");
    const [note, setNote] = useState("");

    const link = `${window.location.origin}/${created}`;
    const message = `Join my Pandey Video Call. Code: ${created}\n${link}`;

    const change = (value) => {
        setCode(value.trim().split("/").pop().replace(/\D/g, "").slice(0, 5));
        setNote("");
    };

    const create = async () => {
        try {
            const res = await fetch(`${server}/api/v1/users/create_meeting`, {
                method: "POST",
                headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
            });
            const data = await res.json();
            if (!res.ok) return setNote(data.message);
            setCode(data.code);
            setCreated(data.code);
            setNote(`Valid until ${new Date(data.expiresAt).toLocaleString("en-IN")}`);
        } catch (e) {
            setNote("Unable to reach the server.");
        }
    };

    const copy = () =>
        navigator.clipboard.writeText(link)
            .then(() => setNote("Invite link copied"))
            .catch(() => setNote(link));

    return (
        <div className="meetingBox">
            {canCreate && <Button variant="outlined" size="large" onClick={create}>New meeting</Button>}
            {created && (
                <div className="invite">
                    <strong>{created}</strong>
                    <Button startIcon={<ContentCopy />} onClick={copy}>Copy link</Button>
                    <Button startIcon={<WhatsApp />} href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">WhatsApp</Button>
                    {navigator.share && (
                        <Button startIcon={<Share />} onClick={() => navigator.share({ text: message }).catch(() => {})}>More</Button>
                    )}
                </div>
            )}
            <TextField label="Meeting code or link" value={code} onChange={(e) => change(e.target.value)} />
            <Button variant="contained" size="large" disabled={code.length !== 5} onClick={() => onEnter(code)}>Join</Button>
            {note && <Alert severity="info">{note}</Alert>}
        </div>
    );
}