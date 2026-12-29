import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@mui/material";
import { AuthContext } from "../contexts/AuthContext";
import withAuth from "../utils/withAuth";
import Shell from "./Shell";

function History() {
    const { getHistoryOfUser } = useContext(AuthContext);
    const [meetings, setMeetings] = useState([]);

    useEffect(() => {
        getHistoryOfUser()
            .then((data) => setMeetings(Array.isArray(data) ? [...data].reverse() : []))
            .catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <Shell title="Meeting history" text={meetings.length ? "Your recent meetings" : "No meetings yet."}
            actions={<Button component={Link} to="/home" variant="outlined">Back</Button>}>
            {meetings.map((m) => (
                <div className="row" key={m._id}>
                    <b>{m.meetingCode}</b>
                    <span>{new Date(m.date).toLocaleString("en-IN")}</span>
                </div>
            ))}
        </Shell>
    );
}

export default withAuth(History);