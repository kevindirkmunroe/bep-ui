import { NavLink, useParams } from "react-router-dom";
import "./dashboardTabs.css";
import React from "react";

export default function DashboardTabs() {
    const { userId } = useParams<{ userId: string }>();

    if (!userId) {
        return null;
    }

    return (
        <div className="dashboard-tab-bar">
            <NavLink
                to={`/dashboard/${userId}/events`}
                className="dashboard-tab"
            >
                <img alt={"wtf"} style={{fontSize: "15px", width: "20px", height: "20px"}}
                     src={"/icons8-home-48-black.png"}/><br/>
                <span className="dashboard-tab-label" style={{fontSize:"15px"}}>Home</span>
            </NavLink>

            <NavLink
                to={`/dashboard/${userId}/history`}
                className="dashboard-tab"
            >
                <img alt={"wtf"} style={{fontSize: "15px", width: "20px", height: "20px"}}
                     src={"/icons8-history-48.png"}/><br/>
                <span className="dashboard-tab-label" style={{fontSize: "15px"}}>History</span>
            </NavLink>
            <NavLink
                to={`/dashboard/${userId}/metrics`}
                className="dashboard-tab"
            >
                <img alt={"wtf"} style={{fontSize: "15px", width: "20px", height: "20px"}}
                     src={"/icons8-progress-64-black.png"}/><br/>
                <span className="dashboard-tab-label" style={{fontSize: "15px"}}>Metrics</span>
            </NavLink>
            <NavLink
                to={`/dashboard/${userId}/favorites`}
                className="dashboard-tab"
            >
                <img alt={"wtf"} style={{fontSize: "15px", width: "24px", height: "24px"}}
                     src={"/icons8-star-48-black.png"}/><br/>
                <span className="dashboard-tab-label" style={{fontSize: "15px"}}>Settings</span>
            </NavLink>
        </div>
    );
}
