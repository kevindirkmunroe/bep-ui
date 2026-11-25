import React, {useEffect, useRef, useState} from "react";
import "./proDashboard.css";
import {getPlatformFromUrl} from "../dashboard/events/platforms/platformUrls";
import {api} from "../../utils/api";
import {
    PLATFORM_ICONS,
    PRINTABLE_PLATFORM,
    REQUIRED_AUTH_PLATFORMS
} from "../dashboard/events/platforms/platformTypes.interface";
import {FormPopulationManager} from "./FormPopulationManager";

type ProState = "submitted" | "in_progress" | "skipped" | "error";

export default function ProPlatformControlPanel({event, onClose}) {
    const [publishedUrl, setPublishedUrl] = useState<string>("");
    const [state, setState] = useState<ProState>("submitted");
    const [platformIndex, setPlatformIndex] = useState(0);

    const platforms = event.platforms.sort((a, b) => a.platform.localeCompare(b.platform)) || [];
    const initializedEventRef = useRef<string | null>(null);

    useEffect(() => {
        setPlatformIndex(0);

        if (initializedEventRef.current === event.event_id) {
            return;
        }

        initializedEventRef.current = event.event_id;
    }, [event.event_id]);

    const handleSubmit = async () => {
        try{
            await api.patch(
                `/events/${event.event_id}/platforms/${platforms[platformIndex]}`,
                { status: "submitted" }
            );
        }catch(err){

        }
    };

    useEffect(() => {
        const handler = (event: Event) => {
            const { platformUrl } = (
                event as CustomEvent<{ platformUrl: string }>
            ).detail;


            if(platforms[platformIndex] === getPlatformFromUrl(platformUrl)){
                handleSubmit().then(v => {
                    console.log(`[PlatformRow]  ${platforms[platformIndex]} updated by message ${getPlatformFromUrl(platformUrl)}`);
                }).catch(e =>{
                    console.log(`error updating ${platformUrl}: ${e}`);
                });
            }
        };

        window.addEventListener(
            "AIRHORN_PLATFORM_SUBMITTED",
            handler
        );

        return () => {
            console.log("[PlatformRow] useEffect CLEANUP");

            window.removeEventListener(
                "AIRHORN_PLATFORM_SUBMITTED",
                handler
            );
        };
    }, []);

    const updatePlatform = async () => {
        console.log(`[ProPlatformControlPanel] update platform status=${state} publishedUrl=${publishedUrl}`);
        await api.patch(`/events/${event.event_id}/platforms/${platforms[platformIndex].platform}`, {
            status: state,
            publishedUrl: publishedUrl
        });
    }
    const CHANNEL_NAME = 'airhorn-platform-popup-control';
    const closePlatformPopupWindows = () => {
        // Tell PlatformPopup (anywhere on the same origin) to close itself + its controlled windows
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage({ type: 'CLOSE_ALL' });
        channel.close();
    }


    const handleSaveAndNext = async () => {
        try{
            if(platformIndex < platforms.length -1){
                closePlatformPopupWindows();
                await updatePlatform();
                setPublishedUrl("");
                setPlatformIndex(platformIndex + 1);
                FormPopulationManager.fillForm(event, platforms[platformIndex + 1]);
            }
        }catch(error){
            console.error(`[ProPlatfromControlPanel] Error updating platform ${platforms[platformIndex].platform}`, error);
        }
    };

    const handleSkip = () => {
        if(platformIndex < platforms.length -1){
            closePlatformPopupWindows();
            setPublishedUrl("");
            setPlatformIndex(platformIndex + 1);
            FormPopulationManager.fillForm(event, platforms[platformIndex + 1]);
        }
    };

    const handleRestart = () => {
        closePlatformPopupWindows();
        setPublishedUrl("");
        setPlatformIndex(0);
    };

    const handleView = () => {
        if(platformIndex < platforms.length -1){
            FormPopulationManager.fillForm(event, platforms[platformIndex]);
        }
    };

    return (
        <div className="pro-dashboard-panel" style={{
            display: "flex",
            flexDirection: "column"
        }}>
            <div style={{display: "flex", flexDirection: "row"}}>

                <div>
                    <div style={{display: "flex", flexDirection: "row"}}>
                        <img alt={"platform icon"}
                             style={{transform: "scale(0.85)", filter: "grayscale(100%)", width: "100px", height: "60px"}}
                             src={PLATFORM_ICONS[platforms[platformIndex].platform]} />
                        <h4>{PRINTABLE_PLATFORM[platforms[platformIndex].platform]}{REQUIRED_AUTH_PLATFORMS.includes(platforms[platformIndex].platform) ? " 🔑": ""}</h4>
                    </div>
                </div>
                <div style={{paddingTop: "22px"}}>
                    <button
                        type="button"
                        style={{height: "30px", marginLeft: "10px"}}
                        disabled={platformIndex + 1 === platforms.length}
                        className="btn btn-secondary"
                        onClick={handleView}
                    >
                        View
                    </button>
                </div>
                <div style={{padding: "22px"}}>
                    <label htmlFor="publishedUrl">
                        Published URL:
                    </label>
                    <input
                        style={{minWidth: "300px", marginLeft: "6px"}}
                        id="publishedUrl"
                        type="text"
                        className="form-control"
                        placeholder="https://..."
                        value={publishedUrl}
                        onChange={e => setPublishedUrl(e.target.value)}
                    />
                </div>

                <div style={{paddingTop: "22px"}}>
                    <label htmlFor="proState">
                        Save As:
                    </label>
                    <select style={{marginLeft: "6px"}}
                        id="proState"
                        className="form-select"
                        value={state}
                        onChange={e => setState(e.target.value as ProState)}
                    >
                        <option value="submitted">Submitted</option>
                        <option value="in_progress">In Progress</option>
                        <option value="skipped">Skipped</option>
                        <option value="error">Error</option>
                    </select>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "20px", marginLeft: "18px", height:"30px" }}>
                    <button
                        type="button"
                        disabled={platformIndex + 1 === platforms.length}
                        className="btn btn-secondary"
                        onClick={handleRestart}
                    >
                        Restart &#8635;
                    </button>
                    <button
                        type="button"
                        disabled={platformIndex + 1 === platforms.length}
                        className="btn btn-secondary"
                        onClick={handleSkip}
                    >
                        Skip &rarr;
                    </button>
                    <button
                        type="button"
                        disabled={platformIndex + 1 === platforms.length}
                        className="btn btn-primary"
                        onClick={handleSaveAndNext}
                    >
                        Save & Next &rarr;
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary-greater"
                        onClick={() => {closePlatformPopupWindows(); onClose();}}
                    >
                        Close Control
                    </button>
                </div>
            </div>
        </div>
    );
}
