import {Tooltip} from "react-tooltip";

import { useUser } from "../UserContext";
import { useNavigate } from "react-router-dom";
import CalendarDate from "../utils/CalendarDate";
import React, {useEffect, useState} from "react";
import {api} from "../utils/api";
import BaseDialog, {DialogState} from "./BaseDialog";

export function Banner() {
    const { setUser, user } = useUser();
    const navigate = useNavigate();
    const [dialog, setDialog] = useState<DialogState>(null);
    const [unfulfilledCount, setUnfulfilledCount] = useState<number>(0);

    const handleLogout = () => {
        setDialog({
            type: "confirm",
            title: "Logout",
            message: "Are you sure you want to logout?",
            confirmLabel: "Logout",
            onConfirm: async () => {
                await api.post('/users/logout');
                setUser(null);
                navigate("/");
            }
        });
    };

    const handleAbout = () => {
        navigate("/about");
    }

    const handleAdmin = () => {
        navigate("/user-admin");
    }

    const handleLandingClick = () => {
        window.location.href = import.meta.env.VITE_LANDING_PAGE_URL;
    };

    const userInfoStyle = {
        marginLeft: "auto",
        color: "#D2492C",
        fontSize: "16px",
        fontWeight: 500
    };

    const bannerUrl = import.meta.env.VITE_CALENDAR_URL;

    useEffect(() => {
        async function getUnfulfilledOrderCount(){
            try{

                const result = await api.get("/admin/pro-orders/count");
                console.log(`[Banner] count=${JSON.stringify(result.data.count)}`);
                setUnfulfilledCount(result.data.count);

            }catch(err){
                console.error(`Error getting unfulfilled error count: ${err}`);
            }
        }

        getUnfulfilledOrderCount();
    }, []);

    return (
        <>
        <div style={{
            width: "100%",
            padding: "12px 20px 0px",
            backgroundColor: "#fff",
            color: "#D2492C",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
        }}>
            <Tooltip id="my-tooltip" />
            <div style={{display: "flex", alignItems: "center", gap: "2px", cursor: "pointer"}}
                 onClick={handleLandingClick}>
                <img
                    src="/airhorn.events.png"
                    alt="Logo"
                    style={{
                        height: "40px",
                        width: "auto",
                        objectFit: "contain"
                    }}
                />
                <strong style={{marginLeft: "2px", fontSize: "24px"}}><b
                    style={{color: "black"}}>Airhorn</b>.events</strong>
            </div>

            {dialog && (
                <BaseDialog
                    type={dialog.type}
                    title={dialog.title}
                    message={dialog.message}
                    confirmLabel={dialog.confirmLabel}
                    onConfirm={dialog.onConfirm}
                    onClose={() => setDialog(null)}
                />
            )}
            {user && (
                <div style={{display: "flex", alignItems: "right", marginRight: "50px", marginTop: "16px", padding: "6px"}}>
                    {user?.firstName && (
                        <div className="banner-button" style={{...userInfoStyle, cursor: "pointer"}}
                             data-tooltip-id="my-tooltip"
                             data-tooltip-content="Home"
                             onClick={() => navigate('/')}>
                            <img
                                style={{width: "22px", height: "22px", verticalAlign: "text-bottom", cursor: "pointer"}} src={"/icons8-home-48.png"} alt={'.'}
                            />&nbsp;
                            Home
                            &nbsp;
                        </div>
                    )}

                    <div>
                        <a className="banner-button" style={{...userInfoStyle, cursor: "pointer", marginRight: "10px"}}
                           href={bannerUrl}
                           target="_blank" rel="noopener noreferrer">Live Calendar ↗</a>
                    </div>
                    {user?.firstName && (
                        <div style={{fontSize: "16px", fontWeight: "400"}}>
                            <img
                                style={{width: "18px", height: "18px", marginLeft: "18px", verticalAlign: "text-bottom"}} src={"/icons8-user-male-30.png"} alt={'.'}
                            />&nbsp;
                            {user.firstName}
                            {user.company && ` | ${user.company}`}
                        </div>
                    )}
                    <div className="banner-button" style={{marginLeft: '6px', marginRight: '32px', fontSize: "16px", cursor: "pointer"}}>
                        <p onClick={handleLogout}>|&nbsp;&nbsp;Logout</p>
                    </div>
                    <div className="banner-button" style={{marginLeft: '10px', fontSize: "16px" , cursor: "pointer"}}
                         data-tooltip-id="my-tooltip"
                         data-tooltip-content="About Airhorn.events ...">
                        <p onClick={handleAbout}>About</p>
                    </div>

                    {user.isAdmin && (
                        <div
                            data-tooltip-id="my-tooltip"
                            data-tooltip-content="How'd YOU get here?"
                            onClick={handleAdmin}
                            style={{
                                marginLeft: '34px',
                                height: "40px",
                                fontSize: "16px",
                                borderRadius: "10px",
                                cursor: "pointer",
                                marginRight: "12px",
                                backgroundColor: "#FEF2F2",
                                display: "flex",
                                flexDirection: "row"
                            }}>
                            <p style={{fontSize: "20px", fontWeight: 500}}>&nbsp;&nbsp;🦄&nbsp;Admin</p>
                            <b style={{fontSize: "16px"}}><i>({unfulfilledCount})</i></b>
                        </div>
                    )}
                    <div>
                        <CalendarDate/>
                    </div>
                </div>
            )}
        </div>
        </>
    );
}
