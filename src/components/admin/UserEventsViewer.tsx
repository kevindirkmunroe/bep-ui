import { useEffect, useState } from "react";
import {
    Box,
    Typography,
    List,
    ListItemButton,
    ListItemText,
    TextField,
    CircularProgress,
    Alert
} from "@mui/material";

import { api } from "../../utils/api";
import { EventCompletionLog } from "../dashboard/events/EventCompletionLog";

import type { User, EventDetail } from "../dashboard/events/eventDetailTypes.interface";

import "./UserEventsViewer.css";

export default function UserEventsViewer() {

    const [users, setUsers] = useState<User[]>([]);
    const [events, setEvents] = useState<EventDetail[]>([]);

    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<EventDetail | null>(null);

    const [userSearch, setUserSearch] = useState("");
    const [eventSearch, setEventSearch] = useState("");

    const [loadingUsers, setLoadingUsers] = useState(true);
    const [loadingEvents, setLoadingEvents] = useState(false);

    const [error, setError] = useState("");

    // Load users on mount
    const loadUserData = async () => {
        const { data } = await api.get<User[]>(
            `/users/all`
        );
        setUsers(data);
    };

    useEffect(() => {
        loadUserData()
            .catch(() => setError("Unable to load users"))
            .finally(() => setLoadingUsers(false));
    }, []);

    // Load events when a user is selected
    useEffect(() => {

        if (!selectedUser) return;

        const controller = new AbortController();

        const loadEvents = async () => {

            setLoadingEvents(true);
            setError("");

            try {
                const { data } = await api.get<EventDetail[]>(
                    `/users/${selectedUser.user_id}/events`,
                    { signal: controller.signal }
                );

                if (!controller.signal.aborted) {
                    setEvents(data.data);
                }

            } catch {
                if (!controller.signal.aborted) {
                    setError("Unable to load events");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingEvents(false);
                }
            }
        };

        loadEvents();

        return () => controller.abort();

    }, [selectedUser]);

    const handleUserSelect = (user: User) => {

        if (user.user_id === selectedUser?.user_id) {
            return;
        }

        setEvents([]);
        setSelectedEvent(null);
        setEventSearch("");
        setLoadingEvents(true);
        setSelectedUser(user);
    };

    const filteredUsers = users.filter(user =>
        `${user.username ?? ""} ${user.email ?? ""}`
            .toLowerCase()
            .includes(userSearch.toLowerCase())
    );

    const filteredEvents = events.filter(event =>
        event.title
            .toLowerCase()
            .includes(eventSearch.toLowerCase())
    );

    return (
        <Box className="user-events-viewer">

            {error && (
                <Alert severity="error">
                    {error}
                </Alert>
            )}

            <Box className="uev-columns">

                {/* USERS */}
                <Box className="uev-panel uev-users">

                    <Box className="uev-panel-header">
                        <Typography variant="h6">
                            Users ({filteredUsers.length})
                        </Typography>

                        <TextField
                            size="small"
                            placeholder="Search users..."
                            value={userSearch}
                            onChange={e => setUserSearch(e.target.value)}
                            fullWidth
                        />
                    </Box>

                    <Box className="uev-scroll">

                        {loadingUsers ? (
                            <CircularProgress size={24} />
                        ) : (
                            <List dense disablePadding>

                                {filteredUsers.map(user => (
                                    <ListItemButton
                                        key={user.user_id}
                                        selected={
                                            selectedUser?.user_id === user.user_id
                                        }
                                        onClick={() => handleUserSelect(user)}
                                    >
                                        <ListItemText
                                            primary={user.username || user.email}
                                            secondary={user.email}
                                        />
                                    </ListItemButton>
                                ))}

                            </List>
                        )}

                    </Box>
                </Box>

                {/* EVENTS */}
                <Box className="uev-panel uev-events">

                    <Box className="uev-panel-header">
                        <Typography variant="h6">
                            Events ({filteredEvents.length})
                        </Typography>

                        <TextField
                            size="small"
                            placeholder="Search events..."
                            value={eventSearch}
                            onChange={e => setEventSearch(e.target.value)}
                            disabled={!selectedUser}
                            fullWidth
                        />
                    </Box>

                    <Box className="uev-scroll">

                        {!selectedUser ? (
                            <Typography color="text.secondary">
                                Select a user
                            </Typography>
                        ) : loadingEvents ? (
                            <CircularProgress size={24} />
                        ) : filteredEvents.length === 0 ? (
                            <Typography color="text.secondary">
                                No events found
                            </Typography>
                        ) : (
                            <List dense disablePadding>

                                {filteredEvents.map(event => (
                                    <ListItemButton
                                        key={event.event_id}
                                        selected={
                                            selectedEvent?.event_id === event.event_id
                                        }
                                        onClick={() => setSelectedEvent(event)}
                                    >
                                        <ListItemText
                                            primary={event.title}
                                            secondary={
                                                event.start_datetime?.slice(0, 10)
                                            }
                                        />
                                    </ListItemButton>
                                ))}

                            </List>
                        )}

                    </Box>
                </Box>

                {/* EVENT COMPLETION LOG */}
                <Box className="uev-panel uev-completion-log">

                    <Typography variant="h6">
                        Event Completion Log
                    </Typography>

                    <Box className="uev-scroll">

                        {selectedEvent ? (
                            <>
                                <Typography
                                    variant="subtitle1"
                                    sx={{ mb: 2, fontWeight: 600 }}
                                >
                                    {selectedEvent.title}
                                </Typography>

                                <EventCompletionLog
                                    key={selectedEvent.event_id}
                                    event={selectedEvent}
                                />
                            </>
                        ) : (
                            <Typography color="text.secondary">
                                Select an event
                            </Typography>
                        )}

                    </Box>
                </Box>

            </Box>
        </Box>
    );
}
