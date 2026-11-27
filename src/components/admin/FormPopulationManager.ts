import {DateFields, EventDetail} from "../dashboard/events/eventDetailTypes.interface";
import {Platform, PlatformData} from "../dashboard/events/platforms/platformTypes.interface";
import {PAYLOAD_TRANSFORMATIONS} from "../dashboard/events/platforms/payloadTransfomations";
import {PlatformPayload} from "../dashboard/events/platforms/payloadTypes";
import {getPlatformUrl} from "../dashboard/events/platforms/platformUrls";
import {api} from "../../utils/api";
import buildTrackingUrl from "../../utils/Tracking";

function buildDateFields(startDatetime: string) : DateFields {
    const normalized = startDatetime.replace("T", " ").slice(0, 19);
    const [datePart, timePart] = normalized.split(" ");
    const [year, month, day] = datePart.split("-");
    const [hour24, minute] = timePart.split(":");

    const hourNum = Number(hour24);
    const ampm = hourNum >= 12 ? "PM" : "AM";
    const hour12 = String(hourNum % 12 || 12);

    return {
        start_datetime_local: normalized,        // "2026-06-11 21:00:00"
        event_date: datePart,                    // "2026-06-11"
        event_year: year,
        event_month: month,
        event_day: day,
        event_time_24h: `${hour24}:${minute}`,   // "21:00"
        event_hour_12: hour12,                   // "9"
        event_minute: minute,                    // "00"
        event_ampm: ampm                         // "PM"
    };
}

function toLocalDateTimeString(value: string): string {
    // Handles "2026-06-11 21:00:00" or "2026-06-11T21:00:00"
    return value.replace("T", " ").slice(0, 19);
}

async function buildPayload(event: EventDetail, platform: Platform) : Promise<PlatformPayload>  {
    const payloadTransformationFn = PAYLOAD_TRANSFORMATIONS[platform];
    if(!payloadTransformationFn){
        console.log(`[FormPopulationManager] Error- unsupported platform: ${platform}`);
    }

    return await payloadTransformationFn(event, platform);
}

export class FormPopulationManager {

    static async fillForm(event: EventDetail, platformData: PlatformData){

            const eventCopy = {...event};

            const platform = platformData.platform;
            const tracking_code = platformData.tracking_code;

            // 1. Order Extension to open windows
            const platformUrl = getPlatformUrl(platform);
            const url = new URL(
                `/xr/events/${event.event_id}`,
                window.location.origin
            );
            const referenceUrl = url.href;

            window.postMessage(
                {
                    source: "AIRHORN_UI",
                    type: `OPEN_SUBMISSION_WINDOWS`,
                    platformUrl,
                    referenceUrl
                },
                window.location.origin
            );

            // 2. Create payload with platform and region
            let pl = null;
            try {
                pl = await buildPayload(eventCopy, platform)
            }catch(err){
                console.log(`[PlatformRow] error creating payload for ${platform}: ${err}`);
            }

            // 3. Update database
            // TODO: confirm ProPlatformControlPanel handles update.
            // try {
            //     await api.patch(
            //         `/events/${event.event_id}/platforms/${platform}`,
            //         {
            //             external_url: event.website,
            //             status: "in_progress",
            //             payload: pl,
            //         }
            //     );
            // }catch(err){
            //     console.log(`[PlatformRow] error updating platform ${platform}: ${err}`);
            // }

            // 4. Switch website with tracking URL
            const trackingUrl= buildTrackingUrl(tracking_code);
            eventCopy.website = trackingUrl;
            eventCopy.description = `${event.description}\n\n${trackingUrl}`;

            // 5. post event for extension
            eventCopy.region = pl?.region;
            eventCopy.city = pl?.city ?? undefined;
            eventCopy.address_fields = pl?.address_fields;
            // Break start time into wall-clock event time.
            const localDT = toLocalDateTimeString(eventCopy.start_datetime);
            eventCopy.date_fields = buildDateFields(localDT);

            window.postMessage(
                {
                    type: `AIRHORN_AUTOFILL_${platform}`,
                    platform,
                    payload: {
                        ...eventCopy,
                    }
                },
                "*"
            );

            // Listen:
            window.addEventListener('message', (e) => {
                if (e.source !== window || e.data?.source !== 'airhorn.events.ext') return;
                if (e.data.event === 'submitted') console.log('User clicked Submit on', e.data.pageUrl);
                if (e.data.event === 'result')    console.log('Result URL:', e.data.resultUrl);
            });
    }
}
