import React, {useEffect, useState} from "react";

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import TabContext from '@mui/lab/TabContext';
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';

import ImageCarousel from "./ImageCarousel";
import {useParams} from "react-router-dom";
import {EventDetail} from "./dashboard/events/eventDetailTypes.interface";
import {EventCompletionLog} from "./dashboard/events/EventCompletionLog";

import "./historyView.css";
import {api} from "../utils/api";
import {getEventStatusFromPlatforms} from "./dashboard/events/EventStatus";
import {isOlderThanToday} from "../utils/DateTime";
import BulkImportHistory from "./BulkImportHistory";
import DashboardTabs from "./DashboardTabs";
import {getEventColor} from "./dashboard/EventState";

const getHistoricalEventColor = (event: EventDetail) => {
    const status = getEventStatusFromPlatforms(event);
    const isExpired = isOlderThanToday(event.start_datetime);

    const color = getEventColor(event, status, isExpired);

    return `10px solid ${color}`;
}

export default function HistoryView() {
    const { userId } = useParams<{ userId: string }>();


    const [events, setEvents] = useState<EventDetail[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedEvent, setSelectedEvent] =
        useState<EventDetail | null>(null);
    const [ tabValue, setTabValue] = React.useState('1');

    const handleChange = (event: React.SyntheticEvent, newValue: string) => {
        setTabValue(newValue);
    };

    const loadEvents = async () => {
        try {
            const { data } = await api.get<EventDetail[]>(
                `/users/${userId}/events`
            );

            setEvents(data.data);
        } finally {
            setLoading(false);
        }
    };

    const getEvent = async (eventId: string)  => {
        try {
            const result = await api.get(`/events/${eventId}`);
            return result.data;
        }catch(err){
            console.log(`[HistoryView] error getting event:  ${err}`);
        }
    }

    useEffect(() => {
        if (!userId) return;
        loadEvents();
    }, [userId]);

    useEffect(() => {
        if (!selectedEvent && events.length > 0) {
            setSelectedEvent(events[0]);
        }
    }, [events, selectedEvent]);

    if (loading) {
        return <div>Loading history...</div>;
    }

    if(!userId) return;

    return (
        <div style={{ display: "flex", gap: "2px" }}>
            {/* LEFT: Carousel */}
            <div style={{ flex: "0 0 200px" }}>
                <ImageCarousel />
            </div>
            {/* RIGHT: History */}
            <div style={{ flex: 1, flexDirection: "column", padding: "1px" }}>
                <div style={{paddingLeft: 10}}>
                    <div style={{width: "100%", display: "flex", flexDirection: "row", gap: "20px", marginBottom: "2px"}}>
                        <div className="banner-div" style={{
                            width: "100%",
                            height: "60px",
                            objectFit: "cover",
                            objectPosition: "top",
                            fontWeight: 800,
                            fontSize: "34px",
                            borderRadius: "4px",
                            font: "bold",
                            color: "white",
                            display: "flex",
                            alignContent: "left",
                            alignItems: "center"
                        }}>
                            &nbsp;My Events / &nbsp;<strong style={{fontSize: "34px"}}>History</strong>
                        </div>
                    </div>
                </div>
                <>
                    <div style={{display: "flex", flexDirection: "row"}}>
                        <div className="dashboard-sidebar-wrapper">
                            <DashboardTabs/>
                        </div>
                        <Box sx={{ width: '100%', typography: 'body1',
                            display: "flex",
                            flexDirection: "column",
                            height: "780px",
                            minHeight: 0,
                            overflow: "hidden"}}>
                            <div style={{
                                padding: "8px",
                                margin: "0 10px 10px",
                                display: "flex",
                                flexDirection: "row",
                                flex: 1,
                                minHeight: 0,
                                overflow: "hidden"
                            }}>
                                <TabContext value={tabValue}>
                                    <Box sx={{
                                        display: "flex",
                                        flexDirection: "column",
                                        flex: 1,
                                        minHeight: 0,
                                        overflow: "hidden"
                                    }}>
                                        <TabList
                                            onChange={handleChange}
                                            aria-label="lab tabs"
                                            sx={{borderBottom: 1, borderColor: 'divider'}}
                                        >
                                            <Tab label="🚀 Submitted / Published" value="1"/>
                                            <Tab label="📦 Bulk Actions" value="2"/>
                                        </TabList>
                                    <TabPanel value="1" tabIndex={0}>
                                        <div className="history-layout">

                                            {/* MASTER */}
                                            <div className="history-event-list">
                                                <div className="history-list-header">
                                                    Events ({events.length})
                                                </div>

                                                    <div className="history-event-list-scroll">
                                                        {events.map(event => (
                                                            <button
                                                                key={event.event_id}
                                                                className={
                                                                    "history-event-row " +
                                                                    (selectedEvent?.event_id === event.event_id
                                                                        ? "selected"
                                                                        : "")
                                                                }
                                                                style={{borderLeft: getHistoricalEventColor(event)}}
                                                                onClick={() => setSelectedEvent(event)}
                                                            >
                                                                <span className="history-event-title">
                                                                    {event.title}
                                                                </span>
                                                                                                    <span className="history-event-date">
                                                                    {new Date(event.start_datetime).toLocaleDateString()}
                                                                </span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                            {/* DETAIL */}
                                            <div className="history-event-detail">
                                                {selectedEvent && (
                                                    <EventCompletionLog event={selectedEvent} handleRefresh={loadEvents}/>
                                                )}
                                            </div>
                                        </div>
                                    </TabPanel>
                                    <TabPanel value="2" tabIndex={1}>
                                        <BulkImportHistory userId={userId}/>
                                    </TabPanel>
                                    </Box>
                                </TabContext>
                            </div>
                        </Box>
                    </div>

                    <p/>
                </>
            </div>
        </div>
    )
}
