import React, { useEffect, useState } from "react";

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import TabContext from '@mui/lab/TabContext';
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';

import { api } from "../../utils/api";
import {PlatformData} from "../dashboard/events/platforms/platformTypes.interface";
import OrderFulfillmentPanel from "./OrderFulfillmentPanel";
import"./adminPage.css";
import PlatformClicksChart from "../PlatformClicksChart";
import EventClicksChart from "../EventClicksChart";
import EngagementAnalyticsChart from "../EngagementAnalyticsChart";
import CalendarAnalytics from "../CalendarAnalytics";
import {EventClicksSummaryChart} from "../EventClicksSummaryChart";
import {UserData} from "../../UserContext";
import UserEventsViewer from "./UserEventsViewer";

interface InviteRequest {
    request_id: number;
    email: string;
    name?: string;
    status: string;
    requested_at: string;
    invite_code: string;
}

export interface ProOrder {
    email: string;
    first_name: string;
    last_name: string;
    order_id: string;
    image: string;
    start_datetime: Date;
    event_id: string;
    title: string;
    created_at: string;
    payment_completed_at: string;
    order_fulfilled_at: string;
    platforms: PlatformData[];
}

interface User {
    user_id: string;
    first_name: string;
    last_name:  string;
    company: string;
    email: string;
    username: string;
}

export default function AdminPage() {

    const [inviteRequests, setInviteRequests] = useState<InviteRequest[]>([]);
    const [proOrders, setProOrders] = useState<ProOrder[]>([]);
    const [unfulfilledOnly, setUnfulfilledOnly] = useState(true);
    const [ tabValue, setTabValue] = React.useState('1');
    const [users, setUsers] = useState<[User]>([]);

    const handleChange = (event: React.SyntheticEvent, newValue: string) => {
        setTabValue(newValue);
    };
    const visibleOrders = unfulfilledOnly
        ? proOrders.filter(order => !order.order_fulfilled_at)
        : proOrders;

    const loadUserData = async () => {
        const { data } = await api.get<User[]>(
            `/users/all`
        );
        setUsers(data);
    }

    const loadInviteRequests = async () => {
        const { data } = await api.get<InviteRequest[]>(
            `/admin/invite-requests`
        );
        setInviteRequests(data);
    };

    const loadProOrders = async () => {
        try {
            const {data} = await api.get<ProOrder[]>(
                `/admin/pro-orders`
            );
            setProOrders(data);
        }catch(err){
            console.log(`[AdminPage] err loading proOrders: ${err}`);
        }
    };

    useEffect(() => {
        loadInviteRequests();
        loadProOrders();
        loadUserData();
    }, []);

    const updateOrders = async () => {
        await loadProOrders();
    }

    const onApprove = async (request: InviteRequest) => {

        await api.post("/users/approve", {
            request_id: request.request_id,
            name: request.name,
            email: request.email,
            invite_code: request.invite_code
        });

        // Remove approved request from the pending list
        setInviteRequests(current =>
            current.filter(
                r => r.request_id !== request.request_id
            )
        );
    };

    return (
        <div style={{textAlign: "left", minHeight: "1000px", backgroundColor: "#FEF2F2"}}>
            <p style={{padding: "8px", paddingTop: "20px", paddingLeft: "14px", color: "#D2492C", fontSize: "40px", fontWeight: "bold", marginBottom: "12px"}}><b style={{color:"black"}}>Admin</b> Dashboard</p>
            <Box sx={{ width: '100%', typography: 'body1' }}>
                <TabContext value={tabValue}>
                    <TabList
                        onChange={handleChange}
                        aria-label="lab tabs"
                        sx={{ borderBottom: 1, borderColor: 'divider' }}
                    >
                        <Tab label={`📦 $PRO Order$ (${visibleOrders.length})`} value="1" style={{margin: "6px",border: "4px darkgray solid", borderRadius: "12px", fontSize: "18px", color: "black", fontWeight: "bold"}} />
                        <Tab label="📈 Metrics" value="2" style={{margin: "6px", border: "4px darkgray solid", borderRadius: "12px", fontSize: "18px", color: "black", fontWeight: "bold"}} />
                        <Tab label="✉️ Invite Requests" value="3" style={{margin: "6px",border: "4px darkgray solid", borderRadius: "12px", fontSize: "18px", color: "black", fontWeight: "bold"}}/>
                        <Tab label="📅 User Events" value="4" style={{margin: "6px",border: "4px darkgray solid", borderRadius: "12px", fontSize: "18px", color: "black", fontWeight: "bold"}}/>
                    </TabList>
                    <Box sx={{
                        display: "flex",
                        flexDirection: "column",
                        flex: 1,
                        minHeight: 0,
                        height: "800px",
                        overflow: "hidden"
                    }}>
                        <TabPanel value="1" tabIndex={0}>
                            <button
                                type="button"
                                className={`filter-toggle ${unfulfilledOnly ? "active" : ""}`}
                                onClick={() => setUnfulfilledOnly(prev => !prev)}
                            >
                                Unfulfilled Only
                            </button>
                            &nbsp;({visibleOrders.length})
                            <OrderFulfillmentPanel orders={visibleOrders} onUpdateOrders={updateOrders}/>

                            {inviteRequests?.length === 0 && (
                                <p>No pending Orders to fulfill.</p>
                            )}
                        </TabPanel>
                        <TabPanel
                            value="2"
                            sx={{
                                minHeight: 0,
                                overflow: "auto",
                                p: 0,
                                "&[hidden]": {
                                    display: "none"
                                }
                            }}
                        >
                            <div style={{display: "flex", flexDirection:"row", justifyContent: "space-evenly", overflowY: "auto"}}>
                                <div>
                                    <h3 style={{backgroundColor: "#E5E5E5"}}><code>go.airhorn.events</code> Daily Clicks</h3>
                                    <EngagementAnalyticsChart/>
                                </div>
                                <div>
                                    <h3 style={{backgroundColor: "#E5E5E5"}}><code>calendar.airhorn.events</code> Daily Views</h3>
                                    <CalendarAnalytics/>
                                </div>
                            </div>

                            <h3 style={{backgroundColor: "#E5E5E5"}}>Event Platform Performance</h3>
                            <div style={{display: "flex", flexDirection: "row"}}>
                                <PlatformClicksChart title={"Clicks By Platform (Last 30 Days)"} window={30}/>
                                <PlatformClicksChart title={"Clicks By Platform (All Time)"}/>
                            </div>
                            <h3 style={{backgroundColor: "#E5E5E5"}}>Event Performance</h3>
                            <EventClicksSummaryChart title={"30-Day Summary"} timeWindow={"30 days"}/>
                            <EventClicksChart title={"Top 10 Events (Last 30 Days)"} timeWindow={"30 days"} />

                            <EventClicksSummaryChart title={"All-Time Summary"} />
                            <EventClicksChart title={"Top 10 Events (All Time)"}/>

                        </TabPanel>
                        <TabPanel value="3" tabIndex={0}>
                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse"
                            }}
                        >
                            <thead>
                            <tr>
                                <th>User Email</th>
                                <th>User Name</th>
                                <th>Status</th>
                                <th>Requested</th>
                                <th></th>
                            </tr>
                            </thead>

                            <tbody>
                            {inviteRequests?.map(request => (
                                <tr style={{backgroundColor: request.status !== 'approved' ? 'lightyellow' : ""}}
                                    key={request.request_id}>

                                    <td>{request.email}</td>

                                    <td>{request.name ?? ""}</td>
                                    <td>{request.status}</td>

                                    <td>
                                        {new Date(
                                            request.requested_at
                                        ).toLocaleString()}
                                    </td>

                                    <td>
                                        {request.status !== 'approved' ? (
                                            <button
                                                onClick={() => onApprove(request)}
                                            >
                                                ✅&nbsp;Approve
                                            </button>
                                        ) : (<>---</>)
                                        }
                                    </td>

                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </TabPanel>
                        <TabPanel
                            value="4"
                            sx={{
                                display: "flex",
                                flexDirection: "column",
                                flex: 1,
                                minHeight: 0,
                                overflow: "hidden",
                                p: 0,
                                "&[hidden]": {
                                    display: "none"
                                }
                            }}
                        >
                        <UserEventsViewer />
                    </TabPanel>
                    </Box>
                </TabContext>
            </Box>
        </div>
    );
}
