import {useNavigate, useOutletContext} from "react-router-dom";
import {EventDetail} from "./eventDetailTypes.interface";
import {EventSummary} from "./EventSummary";
import {getEventStatusFromPlatforms} from "./EventStatus";
import {isOlderThanToday} from "../../../utils/DateTime";
import {useUser} from "../../../UserContext";


export function ActiveEventsPage() {
    const { events, reload, eventScrollRef } = useOutletContext<{
        events: EventDetail[];
        reload: () => Promise<void>;
        eventScrollRef: React.RefObject<null>;
    }>();
    const { setEditingEvent } = useOutletContext<{ setEditingEvent:  React.Dispatch<React.SetStateAction<EventDetail | null>> }>();
    const { setViewingEvent } = useOutletContext<{ setViewingEvent:  React.Dispatch<React.SetStateAction<EventDetail | null>> }>();

    const activeEvents = (events || []).filter(e => {
        return !isOlderThanToday(e.start_datetime);
    });

    const pastEvents = events.filter((e) => !activeEvents.includes(e));

    const navigate = useNavigate();
    const {user} = useUser();
    if(user){
        user.eventCount = activeEvents.length;
        user.totalEventCount = events.length;
        user.promoteEventCount = activeEvents.filter((e) =>
            e.is_locked &&
            getEventStatusFromPlatforms(e) !== "submitted").length;
    }

    const handlePromote = (event: EventDetail) => {
        navigate(`/dashboard/${user?.userId}/events/${event.event_id}`);
    };

    const handleViewEventStatus= (event:EventDetail) => {
        navigate(`/dashboard/${user?.userId}/events/${event.event_id}/status`)
    }

    return (
        <div style={{marginTop: 10}}>
            {activeEvents.length === 0 && <p>No Active Events</p>}
            <div style={{display: "flex", flexDirection: "column", alignItems: "center"}}>
                {activeEvents.map(e => (
                    <EventSummary key={e.event_id}
                                  event={e}
                                  reload={reload}
                                  onEdit={setEditingEvent}
                                  onView={setViewingEvent}
                                  onViewEventStatus={handleViewEventStatus}
                                  onPromote={handlePromote}/>
                ))}
            </div>
            <div style={{width: "100%", marginLeft: "24px", display: "flex", flexDirection: "row", alignItems: "flex-start"}}><strong>Today</strong></div>
            <hr ref={eventScrollRef} style={{color: "lightgray", marginBottom: "12px", width: "95%"}} />
            <div style={{display: "flex", flexDirection: "column", alignItems: "center"}}>
                {pastEvents.map(e => (
                    <EventSummary key={e.event_id}
                                  event={e}
                                  reload={reload}
                                  onView={setViewingEvent}
                                  onViewEventStatus={handleViewEventStatus} />
                ))}
            </div>
        </div>
    );
}
