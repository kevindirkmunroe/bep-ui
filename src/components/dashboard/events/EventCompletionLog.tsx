import {PLATFORM_ICONS, PlatformData, PRINTABLE_PLATFORM} from "./platforms/platformTypes.interface";
import {EventDetail} from "./eventDetailTypes.interface";
import "./eventCompletionLog.css";
import React, {useEffect, useState} from "react";
import {encode} from "../../../utils/Tracking";
import {api} from "../../../utils/api";
import Modal from "../../Modal";
import EventDetailView from "../EventDetailView";
import {formatDateTime} from "../../../utils/DateTime";
import { generateEventReport } from
        "../../../utils/generateEventReport";

interface EventCompletionLogProps {
    event: EventDetail;
    handleRefresh?: () => Promise<void> | undefined;
}

export function EventCompletionLog({ event, handleRefresh }: EventCompletionLogProps) {
    const [showEventDetailForm, setShowEventDetailForm] = useState(false);
    const [submittedEvent, setSubmittedEvent] = useState<EventDetail | null>(null);
    const loadSubmittedEvents = async () => {
        try {
            const { data } = await api.get<EventDetail[]>(
                `/events/${event.event_id}`
            );

            setSubmittedEvent(data);
        }catch(error){
            console.error(`[EventCompletionLog] Error loading event stats: ${error}`);
        }
    };
    const [downloadingReport, setDownloadingReport] = useState(false);
    const handleDownloadReport = async () => {

        if (!submittedEvent || downloadingReport) return;

        setDownloadingReport(true);

        try {
            await generateEventReport({
                ...event,
                platforms: submittedEvent.platforms
            });
        } catch (error) {
            console.error(
                "[EventCompletionLog] Error generating report:",
                error
            );
        } finally {
            setDownloadingReport(false);
        }
    };
    const [submittedEvents, setSubmittedEvents] = useState<EventDetail| null>(null)
    useEffect(() => {
        if (!event) return;
        loadSubmittedEvents();
    }, [event]);

    const submittedPlatforms = submittedEvent?.platforms.filter(
        p => p.status === "submitted" || p.status === "skipped" || p.status === "error"
    );

    const formatDate = (date: string | null | undefined) => {
        if (!date) return "—";

        const newDate = new Date(date);
        newDate.setHours(newDate.getHours() - 7);

        return newDate.toLocaleString("en-US", {
            timeZone: "America/Los_Angeles",
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZoneName: "short"
        });
    };

    const AUTO_PUBLISHED_PLATFORMS = ["indybay", "dothebay", "sfstation", "patch"];

    const totalClicks = submittedPlatforms?.reduce((sum, item) => sum + item.click_count, 0);

    const sortPlatformDataByClicks = (a: PlatformData, b: PlatformData) => {
        const acc = a.click_count || 0;
        const bcc = b.click_count || 0;
        return bcc - acc;
    }

    return (
        <div className="completion-log">
            { showEventDetailForm && (
                <Modal onClose={() => setShowEventDetailForm(false)}>
                    <EventDetailView
                        event={event}
                        onClose={() => {
                            setShowEventDetailForm(false);
                        }
                        }/>
                </Modal>
            )}
            <div className="completion-event-info">
                <div style={{display: "flex", flexDirection: "row", marginTop: "12px"}}>
                    <img src={"/noun_ResearchPaper_3678033_@700.png"} style={{
                        width: "28px",
                        height: "28px"
                    }}/>
                    <div style={{display: "flex", flexDirection: "column"}}>
                        <strong style={{fontSize: "18px", fontWeight: "600"}}><b>{event.title}</b></strong>
                        <p>{formatDateTime(event.start_datetime)}</p>
                        <p style={{fontSize: "14px"}}>Event ID: {event.event_id}</p>
                    </div>
                    <div style={{flex: 1}}/>
                    <div style={{display: "flex", flexDirection: "row"}}>
                        <button className="btn btn-secondary"
                                style={{margin: "8px"}}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowEventDetailForm(true);
                                }}
                        >
                            <img src={"/icons8-preview-48-coral.png"} style={{width: "24px", height: "24px"}}/>
                            View Detail
                        </button>
                        { handleRefresh &&
                            (
                                <button
                                    style={{margin: "8px"}}
                                    onClick={handleRefresh}
                                    className={"btn btn-secondary"}>
                                    <img alt="Refresh" src={"/icons8-refresh-30.png"} style={{width: "24px", height: "24px"}}/>
                                    Refresh Status
                                </button>
                            )
                        }
                        <button
                            className="btn btn-secondary"
                            style={{ margin: "8px" }}
                            disabled={!submittedEvent || downloadingReport}
                            onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadReport();
                            }}
                        >
                            <span style={{ fontSize: "20px" }}><img src={'/google-sheets.png'} style={{ height: "22px"}}/></span>

                            {downloadingReport
                                ? "Generating..."
                                : "Download Report"}
                        </button>
                    </div>
                </div>
            </div>

            <div className="completion-divider"/>
            <div style={{padding: "8px", marginBottom:"8px", justifyContent: "center", backgroundColor: "#FFFFF0" , border: "1px solid black", display:"flex", flexDirection: "row"}}>
                <div style={{marginTop: "4px", padding:"4px"}}>Total Clicks:&nbsp;</div>
                <strong style={{marginTop: "4px",padding:"4px", fontSize:"40px"}}>{totalClicks}</strong>
            </div>
            <div className="table-container">
                <table className="completion-table">
                    <thead>
                    <tr>
                        <th>Delivery Platform</th>
                        <th>Date Completed</th>
                        <th>Delivery Status</th>
                        <th>Tracking Code</th>
                        <th>⬆Clicks</th>
                        <th>Event URL ↗</th>
                    </tr>
                    </thead>

                    <tbody>
                    {submittedPlatforms?.length === 0 && (<tr><td style={{textAlign: "center"}} colSpan={6}>No Data</td></tr>)}
                    {submittedPlatforms?.sort((a, b) => sortPlatformDataByClicks(a, b)).map(p => (
                        <tr key={p.platform}>
                            <td style={{minWidth: "200px"}}>
                                <div className="completion-platform">
                                    <img
                                        src={PLATFORM_ICONS[p.platform]}
                                        alt=""
                                    />
                                    {PRINTABLE_PLATFORM[p.platform] ?? p.platform}
                                </div>
                            </td>

                            <td style={{minWidth: "180px"}}>{formatDate(p.date_published)}</td>
                            <td>{p.status === 'published' ? (AUTO_PUBLISHED_PLATFORMS.includes(p.platform)? "Published":
                                "Submitted pending Verification") : p.status}</td>
                            <td>{encode(p.tracking_code)}</td>
                            <td>{p.click_count}</td>
                            <td style={{maxWidth: "240px"}}><a target="_blank" href={p.published_url}>{p.published_url}</a></td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

        </div>
    );
}
