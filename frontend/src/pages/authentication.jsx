import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TextField, Button, IconButton, InputAdornment, Alert } from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { AuthContext } from "../contexts/AuthContext";
import "../styles/auth.css";

const RULES = [
    ["At least 8 characters", (p) => p.length >= 8],
    ["One uppercase letter (A-Z)", (p) => /[A-Z]/.test(p)],
    ["One lowercase letter (a-z)", (p) => /[a-z]/.test(p)],
    ["One number (0-9)", (p) => /\d/.test(p)],
    ["One special character (@, #, ! etc.)", (p) => /[^A-Za-z0-9\s]/.test(p)],
];

const EMPTY = { name: "", email: "", username: "", password: "" };

export default function Authentication() {
    const [params, setParams] = useSearchParams();
    const isSignup = params.get("mode") === "signup";
    const [form, setForm] = React.useState(EMPTY);
    const [show, setShow] = React.useState(false);
    const [error, setError] = React.useState("");
    const [success, setSuccess] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const { handleRegister, handleLogin } = React.useContext(AuthContext);

    const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setError(""); };
    const switchMode = (signup) => { setParams(signup ? { mode: "signup" } : {});};

    const validate = () => {
        if (isSignup) {
            if (form.name.trim().length < 2) return "Please enter your full name.";
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Please enter a valid email address.";
            if (!/^[A-Za-z0-9_]{3,20}$/.test(form.username.trim())) return "Username: 3-20 letters, numbers or _ only.";
            if (!RULES.every(([, ok]) => ok(form.password))) return "Password does not meet all the rules.";
        } else if (!form.username.trim() || !form.password) {
            return "Enter your username and password.";
        }
        return "";
    };

    const submit = async (e) => {
        e.preventDefault();
        const problem = validate();
        if (problem) return setError(problem);
        setLoading(true);
        setSuccess("");
        try {
            if (isSignup) {
                await handleRegister(form.name.trim(), form.email.trim(), form.username.trim(), form.password);
                switchMode(false);
                setSuccess("Account created. Log in with your username and password.");
            } else {
                await handleLogin(form.username.trim(), form.password);
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to reach the server. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const field = (name, label, extra = {}) => (
        <TextField fullWidth required margin="dense" name={name} label={label} value={form[name]} onChange={change} {...extra} />
    );

    return (
        <main className="auth">
            <aside className="auth-side">
                <img src="/pandey-video-logo.jpg" alt="" />
                <h2>Pandey Video Call</h2>
                <p>Meet face to face from your browser, on laptop or phone.</p>
                <ul>
                    <li>Video and audio calls with a meeting code</li>
                    <li>In-call chat and screen sharing</li>
                    <li>Your meeting history in one place</li>
                </ul>
            </aside>
            <section className="auth-panel">
                <form className="auth-form" onSubmit={submit} noValidate>
                    <Link to="/" className="auth-brand"><img src="/pandey-video-logo.jpg" alt="" />Pandey Video Call</Link>
                    <h1>{isSignup ? "Create your account" : "Welcome back"}</h1>
                    <p>{isSignup ? "Sign up with your email and choose a username." : "Log in with your username and password."}</p>
                    {success && <Alert severity="success">{success}</Alert>}
                    {error && <Alert severity="error">{error}</Alert>}
                    {isSignup && field("name", "Full name", { autoComplete: "name" })}
                    {isSignup && field("email", "Email", { type: "email", autoComplete: "email" })}
                    {field("username", "Username", { autoComplete: "username" })}
                    {field("password", "Password", {
                        type: show ? "text" : "password",
                        autoComplete: isSignup ? "new-password" : "current-password",
                        InputProps: {
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} edge="end">
                                        {show ? <VisibilityOff /> : <Visibility />}
                                    </IconButton>
                                </InputAdornment>
                            ),
                        },
                    })}
                    {isSignup && (
                        <ul className="auth-rules">
                            {RULES.map(([text, ok]) => (
                                <li key={text} className={ok(form.password) ? "ok" : ""}>{ok(form.password) ? "✓" : "○"} {text}</li>
                            ))}
                        </ul>
                    )}
                    <Button type="submit" variant="contained" size="large" fullWidth disabled={loading} sx={{ mt: 2 }}>
                        {loading ? "Please wait..." : isSignup ? "Create account" : "Log in"}
                    </Button>
                    <Button fullWidth onClick={() => switchMode(!isSignup)} sx={{ mt: 1 }}>
                        {isSignup ? "Already have an account? Log in" : "New here? Create an account"}
                    </Button>
                </form>
            </section>
        </main>
    );
}