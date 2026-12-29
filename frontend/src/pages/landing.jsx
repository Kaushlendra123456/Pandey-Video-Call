import React, { useState } from "react";
import "../App.css";
import "../styles/landing.css";
import { Link, useNavigate } from "react-router-dom";

export default function LandingPage() {
    const router = useNavigate();
    const [open, setOpen] = useState(false);

    return (
        <div className="landingPageContainer">
            <nav>
                <div className="navHeader">
                    <img src="/pandey-video-logo.jpg" alt="" />
                    <h2>Pandey Video Call</h2>
                </div>
                <button className="navToggle" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
                <div className={open ? "navlist open" : "navlist"}>
                    <p onClick={() => router("/guest")}>Join as Guest</p>
                    <p onClick={() => router("/auth?mode=signup")}>Register</p>
                    <div onClick={() => router("/auth")} role="button">
                        <p>Login</p>
                    </div>
                </div>
            </nav>

            <div className="landingMainContainer">
                <div>
                    <h1><span style={{ color: "#FF9839" }}>Connect</span> with your loved Ones</h1>
                    <p>Cover a distance by Pandey Video Call</p>
                    <div role="button">
                        <Link to="/auth?mode=signup">Get Started</Link>
                    </div>
                </div>
                <div>
                    <img src="/mobile.png" alt="" />
                </div>
            </div>
        </div>
    );
}