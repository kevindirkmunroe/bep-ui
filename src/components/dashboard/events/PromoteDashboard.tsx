import React, {useEffect, useMemo, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";

import {EventDetail} from "./eventDetailTypes.interface";
import {useUser} from "../../../UserContext";
import {api} from "../../../utils/api";
import ImageCarousel from "../../ImageCarousel";
import EventBreadcrumb from "./EventBreadcrumb";
import Modal from "../../Modal";
import ServiceSelectionPage, {ServiceSelectionStatus} from "./payments/ServiceSelectionPage";
import EventOrderPage from "./payments/EventOrderPage";
import {EventOrderManager} from "../../../workflows/payment/EventOrderManager";
import {EventOrder} from "../../../workflows/payment/EventOrder";
import {LiveStripeSessionManager} from "../../../workflows/payment/LiveStripeSessionManager";
import DashboardTabs from "../../DashboardTabs";
import {StripeSessionManagerFactory} from "../../../workflows/payment/StripeSessionManagerFactory";
import PromotedEventsPanel from "./PromotedEventsPanel";


export default function PromoteDashboard() {
    const { userId, eventId } = useParams();
    const { user } = useUser();
    const navigate = useNavigate();
    if (!eventId) {
        throw new Error("eventId is required");
    }

    const [event, setEvent] = useState<EventDetail | null>(null);
    const [eventOrder, setEventOrder] = useState<EventOrder | null>(null);

    const [showEventOrderModal, setShowEventOrderModal] = useState(false);
    const [showEventOrderSelectionModal, setShowEventOrderSelectionModal] = useState(false);

    const eventOrderManager = useMemo(
        () => new EventOrderManager(),
        []
    );

    useEffect(() => {
        const loadEvent = async () => {
            // get event...
            const res = await api.get(`/events/${eventId}`);
            setEvent(res.data);

            // get event order...
            const order = await eventOrderManager.getOrCreateEventOrder(eventId);
            setEventOrder(order);
            if(!order){
                return;
            }
            if(order.promote_selection === ServiceSelectionStatus.NO_SELECTION){
                setShowEventOrderSelectionModal(true);
            }else{
                setShowEventOrderModal(true);
            }
        };

        loadEvent();
    }, [eventId]);

    const [extensionInstalled , setExtensionInstalled] = useState(false);
    const [extensionVersion, setExtensionVersion] = useState("Unknown");

    useEffect(() => {
        const timeout = setTimeout(() => {
            setExtensionInstalled(false);
        }, 1000);

        const handler = (event: MessageEvent) => {
            if (event.data?.type === "LOCALBUZZ_PONG") {
                clearTimeout(timeout);
                setExtensionInstalled(true);
                setExtensionVersion(event.data.version);
            }
        };
        window.addEventListener("message", handler);
        window.postMessage(
            {
                type: "LOCALBUZZ_PING"
            },
            "*"
        );
        return () => {
            window.removeEventListener("message", handler);
        };
    }, []);

    const onCreateUpdateOrder = async (selection: ServiceSelectionStatus) => {
        const isBeta = import.meta.env.VITE_APP_MODE_BETA;
        console.log(`import.meta.env.VITE_APP_MODE_BETA = ${import.meta.env.VITE_APP_MODE_BETA}`);
        if(!eventOrder){
            console.log(`[PromoteDashboard] CREATING NEW ORDER...`);
            const newOrder = {
                promote_selection: selection,
                event_id: eventId,
                retry_count: 0,
            }
            const paidNewOrder = {
                promote_selection: selection,
                event_id: eventId,
                retry_count: 0,
                payment_completed_at: new Date()
            }
            const result = await api.post(`/orders`, isBeta === 'true' ? paidNewOrder : newOrder);
            setEventOrder(result.data as EventOrder);
        }else{
            console.log(`[PromoteDashboard] UPDATING ORDER...`);
            // update order selection
            eventOrder.promote_selection = selection;
            if(isBeta === 'true'){
                console.log(`[PromoteDashboard] BETA SETTING payment_completed_at`);
                eventOrder.payment_completed_at = new Date();
            }
            await api.put(`/orders/${eventOrder.order_id}`, eventOrder);
        }

        setShowEventOrderSelectionModal(false);
        //
        // In BETA DIY mode is free. Mark the order as paid.
        //
        if(!(isBeta === 'true')){
            // Show Stripe integration
            setShowEventOrderModal(true);
        }
    }

    if (!event || !event.platforms) return <div>Loading...</div>;

    window.postMessage(
        {
            type: "LOCALBUZZ_PING"
        },
        "*"
    );

    if(!user) return <div>Error retrieving User, please Login again.</div>

    const extensionUrl = import.meta.env.VITE_CHROME_WEB_STORE_EXTENSION_URL;

    return (
        <div style={{ display: "flex", gap: "2px" }}>
            {/* LEFT: Carousel */}
            <div style={{ flex: "0 0 200px" }}>
                <ImageCarousel />
            </div>
            {/* RIGHT: Existing content */}
            <div style={{ flex: 1 }}>
                <div style={{paddingLeft: "6px"}}>
                    <div style={{ width: "100%", display: "flex", flexDirection: "row", gap: "20px", marginBottom: "2px" }}>
                        <div className="banner-div" style={{
                            width: "100%",
                            height: "60px",
                            marginLeft: "5px",
                            marginTop: "1px",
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
                            &nbsp;My Events / Publish
                        </div>
                    </div>

                    <div style={{display: "flex", flexDirection: "row"}}>
                        <div className="dashboard-sidebar-wrapper">
                            <DashboardTabs/>
                        </div>
                        <div style={{display: "flex", flexDirection: "column", marginTop: "10px"}}>
                            <div style={{display: "flex", flexDirection: "row", alignItems: "right"}}>
                                <div style={{flex: "0 0 80%"}}>
                                    <EventBreadcrumb event={event}
                                                     totalEventCount={user?.totalEventCount || 0}
                                                     promoteEventCount={user?.promoteEventCount || 0}
                                                     eventCount={user?.eventCount || 0}/>
                                </div>
                                <div style={{fontSize: "11px", width: "100%", flex: "0 0 20%"}}>
                                    {extensionInstalled ? "🟢 Extension OK | " + extensionVersion :
                                        <div>
                                            <div>⚠️ Extension Not Installed</div>
                                            <div><a href={extensionUrl} target="_blank">Install Extension</a><br/>
                                                <button className="btn btn-secondary"
                                                        onClick={() => window.location.reload()}>
                                                    Refresh to Connect Extension
                                                </button>
                                            </div>
                                        </div>
                                    }
                                </div>
                            </div>

                            {eventOrder && (
                                <div>
                                    <PromotedEventsPanel setSelectedEvent={setEvent} selectedEvent={event} selectedEventOrder={eventOrder} />
                                </div>
                            )}
                        </div>

                        {showEventOrderSelectionModal && (
                            <Modal style={{width: "70%"}} onClose={() => setShowEventOrderSelectionModal(false)}>
                                <ServiceSelectionPage userId={user?.userId} event={event} onSelectService={onCreateUpdateOrder} />
                            </Modal>
                        )}
                        {showEventOrderModal && eventOrder && !eventOrder.payment_completed_at && (
                            <Modal style={{width: "70%"}} onClose={() => setShowEventOrderModal(false)}>
                                <EventOrderPage     eventOrder={eventOrder}
                                                    eventOrderManager={eventOrderManager}
                                                    stripeSessionManager={StripeSessionManagerFactory.create()}
                                                    onPaymentComplete={() => {
                                                        setShowEventOrderModal(false);
                                                        setShowEventOrderSelectionModal(false);
                                                        }
                                                    }
                                                    onPaymentIncomplete={() =>  {
                                                            setShowEventOrderModal(false);
                                                            navigate(`/dashboard/${userId}/events`);
                                                        }
                                                    }
                                                    />
                            </Modal>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
