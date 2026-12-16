import React, {useEffect, useState} from "react";

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import TabContext from '@mui/lab/TabContext';
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';

import ImageCarousel from "./ImageCarousel";
import {useNavigate, useParams} from "react-router-dom";
import {EventDetail} from "./dashboard/events/eventDetailTypes.interface";
import {EventCompletionLog} from "./dashboard/events/EventCompletionLog";

import "./historyView.css";
import {api} from "../utils/api";
import PlatformClicksChart from "./PlatformClicksChart";
import EventClicksChart from "./EventClicksChart";
import {getEventStatusFromPlatforms} from "./dashboard/events/EventStatus";
import {isOlderThanToday} from "../utils/DateTime";
import BulkImportHistory from "./BulkImportHistory";
import DashboardTabs from "./DashboardTabs";
import {EventColors} from "./dashboard/EventColors";
import {EventClicksSummaryChart} from "./EventClicksSummaryChart";

const getEventColor = (event: EventDetail) => {
    const status = getEventStatusFromPlatforms(event);
    const isExpired = isOlderThanToday(event.start_datetime);

    let color = "lightyellow";
    if(status === "submitted" || status === "in_progress"){
        if(isExpired){
            color = EventColors.PUBLISHED_EXPIRED;
        }else{
            color =  EventColors.PUBLISHED;
        }
    }else{
        if(isExpired && event.is_locked){
            color =  EventColors.ACTIVE_EXPIRED;
        }else if(event.is_locked){
            color =  EventColors.ACTIVE;
        }else{
            color = EventColors.NEW_INACTIVE_EXPIRED;
        }
    }
    return `10px solid ${color}`;
}

export default function HistoryView() {
    const navigate = useNavigate();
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

    const [topClickedEvent, setTopClickedEvent] = useState<EventDetail | null>(null);
    const [topClickedEventTotal, setTopClickedEventTotal] = useState<EventDetail | null>(null);

    const onEventSelected = async (eventId: string) => {
        const result = await getEvent(eventId);
        setTopClickedEvent(result);
    }
    const onEventSelectedTotal = async (eventId: string) => {
        const result = await getEvent(eventId);
        setTopClickedEventTotal(result);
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
                                            <Tab label="📈 Metrics" value="2"/>
                                            <Tab label="📦 Bulk Actions" value="3"/>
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
                                                                style={{borderLeft: getEventColor(event)}}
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
                                    <TabPanel value="2" tabIndex={1}
                                              sx={{
                                                  flex: 1,
                                                  minHeight: 0,
                                                  display: "flex",
                                                  flexDirection: "column",
                                                  overflow: "auto",
                                                  p: 0
                                              }}>

                                            <h4 style={{padding: "6px", backgroundColor: "#E5E5E5", alignItems: "left"}}>Event
                                                Performance</h4>
                                            <div style={{display: "flex", flexDirection: "column"}}>
                                                <EventClicksSummaryChart title={"30-Day Summary"} user_id={userId} timeWindow={"30 days"}/>
                                                <div style={{display: "flex", flexDirection: "row"}}>
                                                    <EventClicksChart title={"Top 10 Clicked Events (Last 30 Days)"} user_id={userId} timeWindow={"30 days"} onEventSelected={onEventSelected}/>
                                                    <div style={{backgroundColor: "snow", borderRadius: "6px", border: "4px solid black"}}>{topClickedEvent && (
                                                        <>
                                                            <button style={{marginTop: "10px"}}  className={"btn btn-secondary"} onClick={() => setTopClickedEvent(null)}>Close</button>
                                                            <EventCompletionLog event={topClickedEvent} />
                                                        </>
                                                    )}</div>
                                                </div>

                                                <EventClicksSummaryChart title={"All-Time Summary"} user_id={userId}/>
                                                <div style={{display: "flex", flexDirection: "row"}}>
                                                    <EventClicksChart title={"Top 10 Clicked Events (All-Time)"} user_id={userId} onEventSelected={onEventSelectedTotal}/>
                                                    <div style={{backgroundColor: "snow", borderRadius: "6px", border: "4px solid black"}}>{topClickedEventTotal && (
                                                        <>
                                                            <button style={{marginTop: "10px"}}   className={"btn btn-secondary"} onClick={() => setTopClickedEventTotal(null)}>Close</button>
                                                            <EventCompletionLog event={topClickedEventTotal} />
                                                        </>
                                                    )}</div>
                                                </div>
                                            </div>

                                            <h4 style={{backgroundColor: "#E5E5E5"}}>Platform Performance</h4>
                                            <div style={{padding: "6px", display: "flex", flexDirection: "row"}}>
                                                <PlatformClicksChart title={"Clicks By Platform (Last 30 Days)"} userId={userId}
                                                                     window={30}/>
                                                <PlatformClicksChart title={"Clicks By Platform (All Time)"} userId={userId}/>
                                            </div>
                                    </TabPanel>
                                    <TabPanel value="3" tabIndex={2}>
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
