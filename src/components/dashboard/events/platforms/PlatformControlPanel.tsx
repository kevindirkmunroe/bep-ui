import {useParams, useSearchParams} from "react-router-dom";
import React, {useCallback, useEffect} from "react";
import ProPlatformControlPanel from "../../../admin/ProPlatformControlPanel";

export function PlatformControlPanel(){

    const CHANNEL_NAME = 'airhorn-platform-popup-control';

    const [searchParams, setSearchParams] = useSearchParams();

    const handleCloseWindows = () => {
        let pId, rId;
        const p = searchParams.get("platformWindowId");
        if(p){
            pId = parseInt(p, 10);
        }
        const q = searchParams.get("referenceWindowId");
        if(q){
            rId = parseInt(q, 10);
        }

        window.postMessage(
            {
                source: "AIRHORN_UI",
                type: `CLOSE_SUBMISSION_WINDOWS`,
                platformWindowId: pId,
                referenceWindowId: rId
            },
            window.location.origin
        );
    }

    // Close Windows message originating from 'Mark Submitted' button in DIY mode...
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.source !== window) return;
            if (event.origin !== window.location.origin) return;
            console.log(`[PlatformControlPanel] handling message: ${JSON.stringify(event.data)}`);
            if (event.data?.type === "CLOSE_SUBMISSION_WINDOWS_COMPLETE") {
                window.close();
            }
        };

        window.addEventListener("message", handleMessage);

        return () => window.removeEventListener("message", handleMessage);
    }, []);


    // Close Windows message originating from 'Skip' or 'Next' button in PRO mode...
    useEffect(() => {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (event) => {
            if (event.data?.type === 'CLOSE_ALL') {
                handleCloseWindows();
            }
        };
        return () => {
            channel.close();
        };
    }, [handleCloseWindows]);


    return (
        <div style={{height: "150px"}}>
            <title>Airhorn - Close Windows</title>
            <div style={{display: "flex", marginLeft: "16px", marginBottom: "12px", alignItems: "center", gap: "2px", cursor: "pointer"}}>
                <img
                    src="/airhorn.events.png"
                    alt="Logo"
                    style={{
                        height: "40px",
                        width: "auto",
                        objectFit: "contain"
                    }}
                />
                <strong style={{marginLeft: "2px", fontSize: "24px", color: "darkgray"}}><b
                    style={{color: "black"}}>Airhorn</b>.events</strong>
            </div>
            <button className="btn btn-primary" style={{fontSize: "18px"}} onClick={handleCloseWindows}>Close Popup Windows</button>
        </div>
    )
}
