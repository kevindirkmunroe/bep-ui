import React, {useEffect, useRef, useState} from "react";
import {Outlet, useParams} from "react-router-dom";
import CreateEditEventForm from "./CreateEditEventForm";
import {getEventStatusFromPlatforms} from "./events/EventStatus";
import {EventbriteEventDetail, EventDetail, FacebookEventDetail} from "./events/eventDetailTypes.interface";
import Modal from "../Modal";
import ImageCarousel from "../ImageCarousel";
import {api} from "../../utils/api";
import FacebookURLInputForm from "./FacebookURLInputForm";
import ImportFacebookEventForm from "./ImportFacebookEventForm";
import ImportEventbriteEventForm from "./ImportEventbriteEventForm";
import {ImportedFacebookEvent} from "./ImportedFacebookEvent";
import ViewToggle from "./events/ViewToggle";
import EventbriteURLInputForm from "./EventbriteURLInputForm";
import {eventbriteJsonLdToEventDetail, getEventbriteJsonLd} from "./EventbriteIngestor";
import './dashboard.css';
import BaseDialog, {DialogState} from "../BaseDialog";
import EventBreadcrumb from "./events/EventBreadcrumb";
import {useUser} from "../../UserContext";
import DashboardTabs from "../DashboardTabs";
import EventDetailView from "./EventDetailView";
import {isOlderThanToday} from "../../utils/DateTime";
import {MOCK_IMPORTED_FACEBOOK_EVENT} from "./MOCK_APIFY_SCRAPER_FACEBOOK_EVENT";
import GoogleSheetsURLInputForm from "./events/GoogleSheetsURLInputForm";
import {GoogleSheetsData} from "../../utils/googleSheetsMapper";

export default function Dashboard() {
    const { userId } = useParams();
    const [events, setEvents] = useState<EventDetail[] | null>([]);
    const [showImportFacebookURLForm, setShowImportFacebookURLForm] = useState(false);
    const [showImportEventbriteURLForm, setShowImportEventbriteURLForm] = useState(false);
    const [showImportGoogleSheetsURLForm, setShowImportGoogleSheetsURLForm] = useState(false);
    const [showImportFacebookEventForm, setShowImportFacebookEventForm] = useState(false);
    const [showImportEventbriteEventForm, setShowImportEventbriteEventForm] = useState(false);
    const [showCreateEventForm, setShowCreateEventForm] = useState(false);
    const [editingEvent, setEditingEvent] = useState<EventDetail | null>(null);
    const [viewingEvent, setViewingEvent] = useState<EventDetail | null>(null);
    const [facebookImportEvent, setFacebookImportEvent] = useState<FacebookEventDetail | null>(null);
    const [eventbriteImportEvent, setEventbriteImportEvent] = useState<EventbriteEventDetail | null>(null);
    const [createEventDate, setCreateEventDate] = useState<Date | null>(null);
    const [dialog, setDialog] = useState<DialogState>(null);

    async function readGoogleSheet(
        sheetUrl: string
    ): Promise<GoogleSheetsData> {
        const params = new URLSearchParams({ sheetUrl });

        const response = await fetch(
            `${import.meta.env.VITE_GOOGLE_SHEETS_AUTH_BASE_URL}/api/google/read?${params}`,
            {
                credentials: "include"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error ?? "Unable to read Google Sheet"
            );
        }

        return data as GoogleSheetsData;
    }

    async function handleImportEventbriteEvent(eventbriteEventUrl: string) {
        if (!eventbriteEventUrl || !eventbriteEventUrl.startsWith('https://www.eventbrite.com/e/')) {
            setDialog({
                type: "error",
                title: "Unable to import Eventbrite URL",
                message: `Incorrect Eventbrite URL format: ${eventbriteEventUrl}`
            });
        }else{
            // get raw data using JSON-LD
            try {
                const raw = await getEventbriteJsonLd(eventbriteEventUrl);
                const eventbriteImportEvent = eventbriteJsonLdToEventDetail(raw, eventbriteEventUrl);

                setEventbriteImportEvent(eventbriteImportEvent);
                setShowImportEventbriteEventForm(true);
            }catch(e){
                alert(`Error importing Eventbrite: Event not found, or is ineligible for import.`);
            }
        }
    }

    async function handleImportFacebookEvent(facebookEventUrl: string) {
        if (!facebookEventUrl || !facebookEventUrl.startsWith('https://www.facebook.com/events')) {
            setDialog({
                type: "error",
                title: "Unable to import Facebook URL",
                message: `Incorrect Facebook URL format: ${facebookEventUrl}`
            });
        }else{
            //
            // TODO: since Apify and Render costs per call, develop this input feature with a static event.
            //  Put Facebook import behind flag VITE_MOCK_FACEBOOK_IMPORT.
            //

            let raw: ImportedFacebookEvent | undefined;
            if(import.meta.env.VITE_MOCK_FACEBOOK_IMPORT === "true") {
                console.log(`[Dashboard] Using MOCK Facebook data, import.meta.env.VITE_MOCK_FACEBOOK_IMPORT = ${import.meta.env.VITE_MOCK_FACEBOOK_IMPORT}`);
                raw = MOCK_IMPORTED_FACEBOOK_EVENT;
            }else{
                let result = null;
                try{
                    result = await api.post<ImportedFacebookEvent>("/events/import/facebook", {
                        facebookEventUrl
                    });
                    setDialog({
                        type: "alert",
                        title: "Import",
                        message: `Imported Facebook Event: ${JSON.stringify(result.data.name)}`
                    });
                }catch(err: Error | any){
                    if(err.status === 404){
                        setDialog({
                            type: "error",
                            title: "Import",
                            message: `Facebook event not found: ${facebookEventUrl}. The event may be private, restricted, or unsupported.`
                        });
                    }else{
                        setDialog({
                            type: "error",
                            title: "Import",
                            message: `Error importing Facebook event: ${err.message}`
                        });
                    }
                }

                raw = result?.data.raw;
                if(!raw){
                    setDialog({
                        type: "error",
                        title: "Import",
                        message: `Facebook import ${facebookEventUrl} failed.`
                    });
                    return;
                }
            }

            // raw data includes \n \t, replace them
            const cleanDescription = raw.description?.replace(/\\n/g, "\n")
                .replace(/\\t/g, "\t");

            const fbImportEvent: FacebookEventDetail = {
                facebookEventURL: facebookEventUrl,
                name: raw.name,
                email: 'info@airhorn.events',
                title: raw.name,
                description: cleanDescription,
                location_name: raw.location.name,
                start_datetime: raw.utcStartDate,
                address: raw.location.streetAddress,
                website: raw.location.url,
                organization: raw.organizedBy,
                category: raw.discoveryCategories[0]?.label,
                city: raw.location.city,
                imported_from: raw.inputUrl,
                is_locked: false,
            }
            setFacebookImportEvent(fbImportEvent);
            setShowImportFacebookEventForm(true);
        }
    }


    function getActiveEventCount(){
        const activeEvents = (events || []).filter(e => {
            return !isOlderThanToday(e.start_datetime);
        });
        return activeEvents.length;
    }

    function getActiveEventCountWithOrder(){
        const activeEvents = (events || []).filter(e => {
            return getEventStatusFromPlatforms(e) !== "submitted" &&
                !isOlderThanToday(e.start_datetime) &&
                e.is_locked;
        });
        return activeEvents.length;
    }

    function getFirstPromotedEvent(events: EventDetail[]){
        return events.find(event => {
            const platforms = event.platforms || [];  // 👈 fix
            const statuses = platforms.map(p => p.status);
            return (statuses.some(s => s === "in_progress"))
        })
    }

    const loadEvents = async () => {
        setShowCreateEventForm(false);
        try{
            const eventsRes = await api.get(`/users/${userId}/events`);
            const eventList = eventsRes.data.data;
            setEvents(eventList);

        } catch (err: Error | any) {
            const status = err.response?.status;

            if (status === 404) {
                setEvents([]);
                return;
            }

            if (status === 401) {
                console.log("Auth not ready yet, retrying...");
                return;
            }

            console.error("loadEvents failed", err);
        }
    };

    useEffect(() => {
        if (!userId) return;

        loadEvents();
    }, [userId]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        if (params.get("googleSheets") === "connected") {
            setShowImportGoogleSheetsURLForm(true);

            params.delete("googleSheets");

            const query = params.toString();

            window.history.replaceState(
                {},
                "",
                window.location.pathname +
                (query ? `?${query}` : "") +
                window.location.hash
            );
        }
    }, []);

    // Breadcrumbs depends on event count being correct
    // for display, otherwise erroneously displays event count = 0
    const userContext = useUser();
    userContext.setUserEventCount(getActiveEventCount());
    userContext.setUserTotalEventCount(events?.length || 0);
    userContext.setUserPromoteEventCount(getActiveEventCountWithOrder());
    if (!userId) return <div style={{marginTop: "50px"}}>Loading...</div>;

    // Apparatus for 'scroll to Today' button.
    const eventScrollRef = useRef(null);
    const handleScroll = () => {
        eventScrollRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'end', // Options: 'start', 'center', 'end', 'nearest'
        });
    };

    // ViewToggle changes whether 'Today' button is visible
    const [isListView, setIsListView] = useState(true);

    return (
        <div
            style={{
                display: "flex",
                gap: 10,
                flex: 1,
                minHeight: 0,
                overflow: "hidden"
            }}>
            {/* LEFT: Carousel */}
            <div
                style={{
                    flex: "0 0 200px",
                    minHeight: 0,
                    overflow: "hidden"
                }}
                className="dashboard-carousel">
                <ImageCarousel/>
            </div>

            {/* RIGHT: Existing content */}
            <div
                style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    marginTop: "1px",
                    overflow: "hidden"
                }}>
                <div
                    style={{
                        height: "100%",
                        minHeight: 0,
                        overflow: "hidden"
                    }}>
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
                    {(showCreateEventForm || editingEvent) && userId && (
                        <Modal onClose={() => setShowCreateEventForm(false)}>
                            <CreateEditEventForm
                                key={editingEvent?.event_id || "new"}   // 👈 Force react to recreate component
                                userId={userId}
                                event={editingEvent || undefined}
                                initialDate={createEventDate}
                                onSuccess={() => {
                                    setShowCreateEventForm(false);
                                    setEditingEvent(null);
                                    loadEvents();
                                }}
                                onCancel={() => {
                                    setShowCreateEventForm(false);
                                    setEditingEvent(null);
                                }}
                            />
                        </Modal>
                    )}
                    {(viewingEvent) && userId && (
                        <Modal onClose={() => setShowCreateEventForm(false)}>
                            <EventDetailView
                                event={viewingEvent}
                                onClose={() => {
                                    setShowCreateEventForm(false);
                                    setViewingEvent(null);
                                }
                                }/>
                        </Modal>
                    )}

                    {showImportEventbriteURLForm && userId && (
                        <Modal onClose={() => setShowImportEventbriteURLForm(false)}>
                            <EventbriteURLInputForm onImport={handleImportEventbriteEvent}
                                                    open={true}
                                                    onClose={() => setShowImportEventbriteURLForm(false)}
                            />
                        </Modal>
                    )}

                    {showImportGoogleSheetsURLForm && userId && (
                        <Modal onClose={() => setShowImportGoogleSheetsURLForm(false)}>
                            <GoogleSheetsURLInputForm readGoogleSheet={readGoogleSheet}
                                                      userId={userId}
                                                      open={true}
                                                      onClose={() => {
                                                          setShowImportGoogleSheetsURLForm(false);
                                                          loadEvents();}
                                                      }
                            />
                        </Modal>
                    )}

                    {showImportFacebookURLForm && userId && (
                        <Modal onClose={() => setShowImportFacebookURLForm(false)}>
                            <FacebookURLInputForm onImport={handleImportFacebookEvent}
                                                  open={true}
                                                  onClose={() => setShowImportFacebookURLForm(false)}
                            />
                        </Modal>
                    )}
                    {showImportFacebookEventForm && userId && (
                        <Modal onClose={() => setShowImportFacebookEventForm(false)}>
                            <ImportFacebookEventForm
                                userId={userId}
                                event={facebookImportEvent || undefined}
                                onSuccess={() => {
                                    setShowCreateEventForm(false);
                                    setShowImportFacebookEventForm(false);
                                    setDialog({
                                        type: "alert",
                                        title: "Import",
                                        message: `Imported Facebook Event: ${JSON.stringify(facebookImportEvent?.title)}`
                                    });
                                    setFacebookImportEvent(null);
                                    loadEvents();
                                }}
                                onCancel={() => {
                                    setShowImportFacebookEventForm(false);
                                    setFacebookImportEvent(null);
                                }}
                            />
                        </Modal>
                    )}
                    {showImportEventbriteEventForm && userId && (
                        <Modal onClose={() => setShowImportEventbriteEventForm(false)}>
                            <ImportEventbriteEventForm
                                userId={userId}
                                event={eventbriteImportEvent || undefined}
                                onSuccess={() => {
                                    setShowCreateEventForm(false);
                                    setShowImportEventbriteEventForm(false);
                                    setDialog({
                                        type: "alert",
                                        title: "Import",
                                        message: `Imported Eventbrite event: ${JSON.stringify(eventbriteImportEvent?.title)}`
                                    });
                                    setEventbriteImportEvent(null);
                                    loadEvents();
                                }}
                                onCancel={() => {
                                    setShowImportEventbriteEventForm(false);
                                    setEventbriteImportEvent(null);
                                }}
                            />
                        </Modal>
                    )}

                    <div style={{
                        width: "100%",
                        display: "flex",
                        flexDirection: "row",
                        gap: "20px",
                        marginBottom: "2px"
                    }}>
                        <div className="banner-div" style={{
                            width: "100%",
                            height: "60px",
                            marginLeft: "3px",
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
                            &nbsp;My Events
                        </div>
                    </div>
                    <div style={{display: "flex", flexDirection: "row"}}>
                        <div className="dashboard-sidebar-wrapper">
                            <DashboardTabs/>
                        </div>
                        <div style={{display: "flex", width: "100%", flexDirection: "column"}}>
                            <div style={{marginTop: "10px", display: "flex", flexDirection: "column"}}>
                                <div style={{
                                    display: "flex",
                                    width: "100%",
                                    flexDirection: "row",
                                    marginBottom: "2px",
                                    justifyContent: "space-between"
                                }}>
                                    <EventBreadcrumb event={events ? getFirstPromotedEvent(events) : null} totalEventCount={events?.length || 0} eventCount={getActiveEventCount()}
                                                     promoteEventCount={getActiveEventCountWithOrder()}/>
                                    <div style={{display: "flex", flexDirection: "row"}}>
                                        <div className="more-actions">
                                            <button className="btn btn-primary-greater"
                                                    title="Add a New Event"
                                                    style={{marginLeft: "4px", fontSize: "16px"}}
                                                    onClick={() => setShowCreateEventForm(true)}>
                                                <img alt={"wtf"} style={{width: "30px", height: "28px"}}
                                                     src={"/icons8-add-calendar-48-white.png"}/>
                                                <b>Add Event...</b>
                                            </button>
                                        </div>
                                        <div style={{display: "flex", flexDirection: "row", paddingLeft: "8px", justifyContent: "center", marginLeft: "8px", borderRadius: "8px", border: "1px solid darkgray "}}>
                                            <img alt={"wtf"} style={{width: "30px", height: "28px", marginTop: "8px"}}
                                                 src={"/icons8-add-calendar-48.png"}/>
                                            <div style={{alignItems: "center", justifyItems: "center",fontSize: "16px", padding: "2px 0px 2px 2px", marginLeft: "6px", marginRight: "8px", fontWeight: "bold", marginTop: "6px", color: "dimgray"}}>
                                                Import
                                            </div>
                                            <button className="btn btn-primary eventbrite-button"
                                                    title="Import Eventbrite Event"
                                                    style={{
                                                        marginTop: "5px",
                                                        fontSize: "14px",
                                                        height: "32px"                                            }}
                                                    onClick={() => {
                                                        setShowImportEventbriteURLForm(true);
                                                    }}>
                                                <svg xmlns="http://www.w3.org/2000/svg"
                                                     viewBox="0 0 999.9999389648438 1213.9000244140625" height="14">
                                                    <g>
                                                        <path
                                                            d="M917 814.9L515.3 501.7c-6.7-5.1.2-15.4 7.5-11.3l156.9 87.9c71.1 39.9 161 16.8 204.1-52.4 45.4-73 21.4-169.1-53.2-212.2L600.4 180.6c-7.3-4.3-1.9-15.3 6-12.2l105.8 42.3c.2.1 2.7 1 3.7 1.3 11.2 3.9 23.3 6.1 35.9 6.1 57.4 0 104.5-45.4 108.6-99.4C865.5 48.9 812 0 748.2 0h-489c-62.8 0-115.5 51.3-114.7 113.9.4 33.3 15.3 63 38.7 83.4 17.6 15.3 76.9 62.8 105.1 85.3 5 4 2.2 12.1-4.3 12.1h-97.9C83.2 295.3 0 378.9 0 482c0 52.1 21.3 99.2 55.6 133.1l566.6 538.5c40.1 37.4 93.9 60.3 153.1 60.3 124.1 0 224.7-100.6 224.7-224.7 0-70.3-32.4-133.1-83-174.3z"
                                                            fill="#fff"></path>
                                                    </g>
                                                </svg>
                                                {/* Eventbrite */}
                                            </button>
                                            <button className="btn btn-primary facebook-button"
                                                    title="Import Facebook Event"
                                                    style={{
                                                        marginTop: "5px",
                                                        fontSize: "14px",
                                                        height: "32px"
                                                    }}
                                                    onClick={() => {
                                                        setShowImportFacebookURLForm(true);
                                                    }
                                                    }>
                                                <svg xmlns="http://w3.org" viewBox="0 0 320 512" width="14" height="14"
                                                     style={{color: "white"}}>
                                                    <path fill="currentColor"
                                                          d="M80 299.3V256H12V171.3H80V114.4C80 47.3 120.7 10 181 10c28.8 0 53.6 2.1 60.8 3v70.5h-41.7c-32.6 0-38.9 15.5-38.9 38.2V171.2h78.2L229.3 256H161.2V512H80V299.3z"/>
                                                </svg>
                                                {/* Facebook */}
                                            </button>
                                            <button className="btn btn-primary google-button"
                                                    title="Import Google Sheet Events"

                                                    style={{
                                                        marginTop: "5px",
                                                        fontSize: "14px",
                                                        height: "32px",
                                                        width: "60px"
                                                    }}
                                                    onClick={() => {
                                                        setShowImportGoogleSheetsURLForm(true);
                                                    }
                                                    }>
                                                <img src={'/google-sheets.png'} style={{ height: "28px"}}/>
                                                {/* Google */}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Toggle views of event list: Calendar | List */}
                            <div style={{paddingTop: "2px"}}>
                                <ViewToggle setIsListView={setIsListView}/>
                            </div>

                            {/* EVENTS */}
                            { isListView &&
                                <button style={{marginBottom: "8px", width: "60px", marginTop: "10px", marginLeft: "32px", alignItems: "center"}}
                                        className={'btn btn-secondary'} onClick={handleScroll}>Today</button>
                            }

                            <div className="dashboard-events">
                                <div
                                    style={{
                                        flex: 1,
                                        minHeight: 0,
                                        overflowY: "auto"
                                    }}>
                                    <Outlet
                                        context={{
                                            events,
                                            setEditingEvent,
                                            setViewingEvent,
                                            setCreateEventDate,
                                            setShowCreateEventForm,
                                            reload: loadEvents,
                                            eventScrollRef
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
