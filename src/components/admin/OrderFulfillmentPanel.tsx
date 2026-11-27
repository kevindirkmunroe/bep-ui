import React, {useEffect, useState} from "react";
import { useUser } from "../../UserContext";

import PromoteFulfillmentPanel from "../dashboard/events/PromoteFulfillmentPanel";
import {ProgressBar} from "../dashboard/events/platforms/ProgressBar";
import {PlatformList} from "../dashboard/events/platforms/PlatformList";

import "./orderFulfillment.css";
import {ProOrder} from "./AdminPage";
import {api} from "../../utils/api";
import {EventDetail} from "../dashboard/events/eventDetailTypes.interface";
import {Platform, PlatformStatus} from "../dashboard/events/platforms/platformTypes.interface";
import {EventCompletionLog} from "../dashboard/events/EventCompletionLog";
import TabList from "@mui/lab/TabList";
import Tab from "@mui/material/Tab";
import TabPanel from "@mui/lab/TabPanel";
import Box from "@mui/material/Box";
import TabContext from "@mui/lab/TabContext";
import Modal from "../Modal";
import EventDetailView from "../dashboard/EventDetailView";
import ProPlatformControlPanel from "./ProPlatformControlPanel";
import {NewWindow} from "../NewWindow";
import {formatDateTime} from "../../utils/DateTime";

interface OrderFulfillmentPanelProps {
    orders: ProOrder[];
    onUpdateOrders: () => Promise<void>;
}

export default function OrderFulfillmentPanel({   orders,
                                                    onUpdateOrders
                                              }: OrderFulfillmentPanelProps) {

    const userCtx = useUser();

    // Work starts with orders...
    const [selectedOrder, setSelectedOrder] =
        useState<ProOrder | null>(orders[0]);
    const [showEventDetailForm, setShowEventDetailForm] = useState(false);
    const [ tabValue, setTabValue] = React.useState('1');
    const [proDashboardIsOpen, setProDashboardIsOpen] = useState(true);

    const handleChange = (event: React.SyntheticEvent, newValue: string) => {
        setTabValue(newValue);
    };

    function truncateString(str: string | undefined, limit: number = 80, ending: string = '...'): string {
        if(!str){
            return "unknown"
        }

        if (str.length <= limit) {
            return str;
        }
        return str.slice(0, limit - ending.length) + ending;
    }

    // Cache of order -> event
    const orderEventMap = new Map<string, EventDetail>();
    const fetchEvent = async (event_id: string): Promise<EventDetail> => {
        const cachedEvent = orderEventMap.get(event_id);

        if (cachedEvent) {
            return cachedEvent;
        }

        const { data } = await api.get<EventDetail>(
            `/events/${event_id}`
        );

        orderEventMap.set(event_id, data);

        return data;
    };
    const [event, setEvent] = useState<EventDetail | null>(null);

    if(selectedOrder === null){
        return (<h2>No Orders available to Fulfill</h2>)
    }

    const handleLoadEvent = async () : Promise<void> => {
        const res = await api.get(`/events/${selectedOrder.event_id}`);
        setEvent(res.data);
    }

    useEffect(() => {
        if (!selectedOrder) return;

        let cancelled = false;

        fetchEvent(selectedOrder.event_id).then(data => {
            if (!cancelled) setEvent(data);
        });

        return () => {
            cancelled = true;
        };
    }, [selectedOrder?.event_id]);

    const markOrderFulfilled = async (order: ProOrder) => {
        try{
            await api.put(`/admin/fulfill-order`, {order_id: order.order_id});
            await onUpdateOrders();
        }catch(err){
            console.error(`[OrderFulfillmentPanel] error overriding fulfill ${order.order_id}: ${err}`);
        }
    }

    useEffect(() => {
        if(!event) return;

        const done = event.platforms.filter(p => p.status === "submitted").length;
        if (event.platforms.length === done && selectedOrder.order_fulfilled_at) {
            // mark event as fulfilled.
            try {
                console.log(`BLOCKED [OrderFulfillmentPanel] auto marking order fulfilled: ${selectedOrder.order_id}`)
                //  markOrderFulfilled(selectedOrder);
            }catch(err){
                console.log(`Error marking order fulfilled:  ${err}`);
            }
        }
    }, [event]);

    const updatePlatformStatus = async (platform: Platform, status: PlatformStatus) => {
        setEvent(prev => {
            if (!prev) return prev;

            return {
                ...prev,
                platforms: prev.platforms.map(p =>
                    p.platform === platform
                        ? { ...p, status }
                        : p
                )
            };
        });

        // update audit log
        try{
            const worker_user_id = userCtx.user?.userId;
            const order_id = selectedOrder.order_id;

            const res = await api.put(`/admin/update-fulfillment-log`,
                {event_id:  selectedOrder.event_id, worker_user_id, order_id});

        }catch(error){
            console.error(error);
        }
    };

    return (
        <div className="order-fulfillment-panel">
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

            {/* LEFT: Orders */}
            <div className="fulfillment-orders-pane">
                <div>
                    {orders.map(order => (
                        <div role={"button"}
                             key={order.order_id}
                             className={
                                 selectedOrder?.order_id === order.order_id
                                     ? "fulfillment-order selected"
                                     : "fulfillment-order"
                             }
                             onClick={() =>
                                 setSelectedOrder(order)
                             }
                        >
                            <div className="fulfillment-order-title" style={{display: 'flex', flexDirection: 'column', fontSize: '16px'}}>
                                <div style={{display: 'flex', flexDirection: "row"}}><p style={{fontSize: '8px'}}>{order.order_fulfilled_at ? "✅" : "🔴"}</p> &nbsp;{order.title}</div>
                                <div style={{fontSize:"14px"}}>&nbsp;&nbsp;⏺&nbsp;{formatDateTime(order.start_datetime.toLocaleString())}</div>
                                <i style={{fontSize:"14px"}}>&nbsp;&nbsp;👤&nbsp;{order.first_name}&nbsp;{order.last_name}</i>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* RIGHT: Selected Order */}
            <div className="fulfillment-platforms-pane">
                <div className="promote-panel-title" style={{width: '94%', padding: '6px', borderRadius: "6px", flexDirection: "row"}}>
                    {selectedOrder?.order_fulfilled_at ? "✅" : (!selectedOrder? "🔘️": "🔴")}&nbsp;{event? truncateString(event.title, 50) : <i>Select Event</i>}
                    {(event) && (
                        <button className="btn btn-secondary"
                                style={{margin: "8px", height: "40px"}}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowEventDetailForm(true);
                                }}
                        >
                            <img src={"/icons8-preview-48-coral.png"} style={{width: "24px", height: "24px"}}/>
                            View
                        </button>
                    )}
                    {selectedOrder?.order_fulfilled_at ?
                        <h4>Fulfilled at {selectedOrder.order_fulfilled_at}</h4> :
                        <button className={"btn btn-secondary"}
                                style={{margin: "8px", height: "40px"}}
                                disabled={!selectedOrder}
                                onClick={() => markOrderFulfilled(selectedOrder)}>
                            <img src={"/icons8-star-48-black.png"} style={{width: "24px", height: "24px"}}/>
                            Mark Order Fulfilled
                        </button>
                    }
                </div>
                { event && !selectedOrder && (
                    <div className="no-order-selected">
                        Select Order
                    </div>
                )}
                {event && selectedOrder && (
                    <div>
                        <Box sx={{ width: '100%', typography: 'body1' }}>
                            <TabContext value={tabValue}>
                                <TabList
                                    onChange={handleChange}
                                    aria-label="lab tabs"
                                    sx={{ borderBottom: 1, borderColor: 'divider' }}
                                >
                                    <Tab label="🛠️ DIY" value="1" style={{fontSize: "18px", color: "black", fontWeight: "bold"}} />
                                    <Tab label="🤖 PRO" value="2" style={{fontSize: "18px", color: "black", fontWeight: "bold"}} />
                                </TabList>
                                <Box sx={{
                                    display: "flex",
                                    flexDirection: "column",
                                    flex: 1,
                                    minHeight: 0,
                                    height: "600px",
                                    overflow: "auto"
                                }}>
                                    <TabPanel value="1" tabIndex={0}>
                                    <PromoteFulfillmentPanel title="DIY">
                                        <ProgressBar
                                            platforms={event.platforms}
                                        />

                                        <PlatformList
                                            extensionInstalled={true}
                                            event={event}
                                            reload={handleLoadEvent}
                                            updatePlatformStatus={updatePlatformStatus}
                                        />
                                    </PromoteFulfillmentPanel>
                                    </TabPanel>
                                    <TabPanel value="2" tabIndex={1}>
                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={proDashboardIsOpen}
                                            onClick={() => setProDashboardIsOpen(true)}
                                        >
                                            &#x25B6;&nbsp;Run PRO Workflow
                                        </button>
                                        {proDashboardIsOpen && (
                                                <NewWindow
                                                    title={"Airhorn - PRO Control Panel"}
                                                    onClose={() => {console.log(`[NewWindow] close`); setProDashboardIsOpen(false);}}
                                                    windowDimensions={'width=1580,height=100,left=100,top=930'}>
                                                    <ProPlatformControlPanel event={event}
                                                                             onMarkAndClose={async ()  => {
                                                                                 await markOrderFulfilled(selectedOrder);
                                                                                 setProDashboardIsOpen(false);
                                                                             }}
                                                                             onClose={async ()  => {
                                                                                 setProDashboardIsOpen(false);
                                                                             }}/>
                                                </NewWindow>
                                            )}
                                        <section className="promote-panel" style={{marginTop: "12px"}}>
                                            <div className="promote-panel-title" style={{display: "flex", flexDirection: "row"}}>
                                                <img src={"/icons8-log-64.png"} style={{width: "34px", height: "34px"}}/><p
                                                style={{marginTop: "4px"}}>&nbsp;Log</p>
                                            </div>
                                            <EventCompletionLog event={event} handleRefresh={handleLoadEvent}/>
                                        </section>
                                    </TabPanel>
                                </Box>
                            </TabContext>
                        </Box>
                    </div>
                )}
            </div>
        </div>
    );
}
