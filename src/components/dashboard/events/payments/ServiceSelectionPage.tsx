import {EventDetail} from "../eventDetailTypes.interface";
import "./serviceSelectionPage.css";
import {Link, useNavigate} from "react-router-dom";
import React from "react";

export enum ServiceSelectionStatus {
    NO_SELECTION = "NO_SELECTION",
    DIY = "DIY",
    PRO = "PRO",
}

export interface ServiceSelectionFormProps {
    userId?: string;
    event?: EventDetail;  // Edit mode
    onSelectService: (selection: ServiceSelectionStatus) => void;
}

export default function ServiceSelectionPage({userId, onSelectService}  : ServiceSelectionFormProps) {

    const navigate = useNavigate();
    const diyEnabled = import.meta.env.VITE_DIY_ENABLED === "true";

    return (
        <main className="pricing-page">
            <div className="pageHero">
                <div className="container">
                    <div className="eyebrow"><h2>Promote Your Event</h2> Pricing & Services</div>
                </div>
            </div>

            <div className="section">
                <div className="container">
                    <div className="prices">
                        <div className="card">
                            <div className="eyebrow">Self-Service (DIY)</div>
                            <h3>You promote with Airhorn.events.</h3>
                            <p>Use your Airhorn account and promotion workflow yourself.</p>

                            <div className="priceRow">
                                <div className="mini"><span>ONE-TIME EVENT</span><strong><br/>FREE</strong></div>
                            </div>

                            <ul>
                                <li>Airhorn.events account</li>
                                <li>Create or import your event</li>
                                <li>Supported promotion workflow</li>
                                <li>Platform status tracking</li>
                            </ul>

                            <button className="btn" style={{fontSize: "16px", color: diyEnabled ? 'black' : 'lightgrey'}}
                                    onClick={diyEnabled ? (e) => {
                                        e.stopPropagation();
                                        onSelectService(ServiceSelectionStatus.DIY)
                                    } : undefined }>
                                {diyEnabled ? "Select DIY" : "Unavailable during Beta"}
                            </button>
                        </div>

                        <div className="card featured">
                            <div className="eyebrow">Pro Service (PRO)</div>
                            <h3>Send us your event. We promote it.</h3>
                            <p>Hand off the promotion work to Airhorn.events custom workflow.</p>

                            <div className="priceRow">
                                <div className="mini"><span>ONE-TIME EVENT</span><strong style={{textDecoration: "line-through"}}>$19.95</strong>
                                    <br/>(🔥BETA🔥)<b>FREE</b></div>
                            </div>

                            <ul>
                                <li>Account managed by Airhorn.events</li>
                                <li>Airhorn handles event promotion</li>
                                <li>Supported destination workflow</li>
                                <li>Promotion completion tracking</li>
                            </ul>
                            <button className="btn" style={{fontSize: "16px"}} onClick={(e) => {
                                e.stopPropagation();
                                onSelectService(ServiceSelectionStatus.PRO)}
                            }>Select PRO</button>
                        </div>

                        <div className="card">
                            <div className="eyebrow">Pro Service XL (PROXL)</div>
                            <h3>Bundle all your events. We promote them all.</h3>
                            <p>Deploy a Calendar-ful of events into the Airhorn.events custom workflow.</p>

                            <div className="priceRow">
                                <div className="mini"><i>up to</i>&nbsp;<span>THREE CALENDAR MONTHS</span><br/><strong>CONTACT US:</strong>&nbsp;<a href="mailto:info@airhorn.events">info@airhorn.events</a>
                                </div>
                            </div>

                            <ul>
                                <li>PRO service applied to all your events</li>
                                <li>Custom Bulk Event Tracking</li>
                            </ul>
                        </div>
                    </div>
                    <div style={{paddingTop: "10px", fontSize: "16px"}}>
                        <button onClick={() => navigate(`/dashboard/${userId}/events`)}
                                style={{marginTop: "6px", fontSize: "16px"}}
                                className="btn btn-secondary">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </main>
    )
}
