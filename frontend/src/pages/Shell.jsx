import React from "react";
import { Link } from "react-router-dom";
import "../styles/home.css";

export default function Shell({ actions, title, text, steps, children }) {
    return (
        <div className="home">
            <header>
                <Link to="/" className="brand"><img src="/pandey-video-logo.jpg" alt="" />Pandey Video Call</Link>
                {actions}
            </header>
            <main className={steps ? "split" : ""}>
                <section className="card">
                    <h1>{title}</h1>
                    <p>{text}</p>
                    {children}
                </section>
                {steps && (
                    <aside>
                        {steps.map(([heading, detail], i) => (
                            <div className="step" key={heading}>
                                <span>{i + 1}</span>
                                <div><b>{heading}</b><p>{detail}</p></div>
                            </div>
                        ))}
                    </aside>
                )}
            </main>
        </div>
    );
}