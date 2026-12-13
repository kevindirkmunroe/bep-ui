import {EventDetail} from "./events/eventDetailTypes.interface";
import {EventColors} from "./EventColors";
import {isOlderThanToday} from "../../utils/DateTime";
import {getEventStatusFromPlatforms} from "./events/EventStatus";

export function isPartiallyLive(event: EventDetail){
    return event.platforms.filter(p => p.platform !== 'airhorn_calendar' && p.status === "submitted").length > 0;
}

export function getEventColor(event: EventDetail, status: string, isExpired: boolean){
    if(status === "submitted"){
        if(isExpired){
            return EventColors.PUBLISHED_EXPIRED;
        }
        return EventColors.PUBLISHED;
    }else{
        if(!event.is_locked){
            return EventColors.NEW_INACTIVE_EXPIRED;
        }else{
            if(isPartiallyLive(event)){
                if(isExpired){
                    return EventColors.PUBLISHED_EXPIRED;
                }
                return EventColors.PUBLISHED;
            }else{
                if(isExpired){
                    return EventColors.ACTIVE_EXPIRED;
                }
                return EventColors.ACTIVE;
            }
        }
    }
}

export function getEventTextColor(event: EventDetail){
    const status = getEventStatusFromPlatforms(event);
    if(status !== "submitted" && !event.is_locked){
        if(isOlderThanToday(event.start_datetime)){
            return "gray";
        }
        return 'black';
    }
    return "white";
}
