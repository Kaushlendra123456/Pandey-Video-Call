import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Menu, MenuItem, Divider, Avatar } from "@mui/material";
import { History, Logout, ExpandMore } from "@mui/icons-material";
import withAuth from "../utils/withAuth";
import { AuthContext } from "../contexts/AuthContext";
import server from "../environment";
import MeetingBox from "./MeetingBox";
import Shell from "./Shell";

const api = `${server}/api/v1/users`;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

const STEPS = [
    ["Create a meeting", "Press New meeting to get a 5-digit code, valid for 24 hours."],
    ["Invite people", "Copy the link or share it on WhatsApp."],
    ["Start it", "Press Join. Guests who came early enter automatically."],
    ["Join someone else", "Paste their code or link and press Join."],
];

function HomeComponent() {
    const navigate = useNavigate();
    const { addToUserHistory } = useContext(AuthContext);
    const [user, setUser] = useState(null);
    const [anchor, setAnchor] = useState(null);

    useEffect(() => {
        fetch(`${api}/get_me`, { headers: authHeader() })
            .then(async (res) => {
                if (res.status === 401) {
                    localStorage.removeItem("token");
                    navigate("/auth");
                } else if (res.ok) setUser(await res.json());
            })
            .catch(() => {});
    }, [navigate]);

    const logout = async () => {
        await fetch(`${api}/logout`, { method: "POST", headers: authHeader() }).catch(() => {});
        localStorage.removeItem("token");
        navigate("/auth");
    };

    const join = async (code) => {
        await addToUserHistory(code).catch(() => {});
        navigate(`/${code}`);
    };

    const avatar = <Avatar sx={{ width: 32, height: 32, bgcolor: "primary.main" }}>{user?.name?.[0]?.toUpperCase()}</Avatar>;

    return (
        <Shell
            title={`Welcome${user ? `, ${user.name}` : ""}`}
            text="Start a new meeting or join with a code."
            steps={STEPS}
            actions={
                <>
                    <Button color="inherit" startIcon={avatar} endIcon={<ExpandMore />} onClick={(e) => setAnchor(e.currentTarget)}>
                        {user?.username || "Account"}
                    </Button>
                    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
                        <div className="who">
                            <b>{user?.name}</b>
                            <span>@{user?.username}</span>
                            <span>{user?.email || "No email saved"}</span>
                        </div>
                        <Divider />
                        <MenuItem onClick={() => navigate("/history")}><History sx={{ mr: 1 }} />History</MenuItem>
                        <MenuItem onClick={logout}><Logout sx={{ mr: 1 }} />Logout</MenuItem>
                    </Menu>
                </>
            }
        >
            <MeetingBox onEnter={join} />
        </Shell>
    );
}

export default withAuth(HomeComponent);