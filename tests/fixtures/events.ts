import type { EventDetail } from "../../src/components/dashboard/events/eventDetailTypes.interface";
import type {
    Platform,
    PlatformData,
    PlatformStatus,
} from "../../src/components/dashboard/events/platforms/platformTypes.interface";
import type { UserData } from "../../src/UserContext";

export function makeFutureIso(daysAhead = 14, hour = 19, minute = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
}

export function makePastIso(daysAgo = 14, hour = 19, minute = 0): string {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
}

export function makePlatformData(
    platform: Platform,
    status: PlatformStatus = "not_started",
    overrides: Partial<PlatformData> = {}
): PlatformData {
    return {
        platform,
        status,
        tracking_code: 1001,
        click_count: 0,
        ...overrides,
    };
}

export function makeUser(overrides: Partial<UserData> = {}): UserData {
    return {
        userId: "user-123",
        username: "testuser",
        firstName: "Alex",
        email: "alex@example.com",
        company: "Bay Area Events",
        eventCount: 0,
        totalEventCount: 0,
        promoteEventCount: 0,
        isAdmin: false,
        ...overrides,
    };
}

export function makeEvent(overrides: Partial<EventDetail> = {}): EventDetail {
    const startDatetime = overrides.start_datetime ?? makeFutureIso(14, 19, 30);
    return {
        name: "Alex Rivera",
        email: "alex@example.com",
        event_id: "evt-100",
        title: "Oakland Jazz Night",
        description: "Live quartet performance in downtown Oakland.",
        location_name: "Starline Social Club",
        start_datetime: startDatetime,
        address: "2236 Martin Luther King Jr Way",
        zip: "94612",
        city: "Oakland",
        region: "East Bay",
        price: "25",
        website: "https://example.com/oakland-jazz",
        organization: "Bay Area Jazz Collective",
        phone: "510-555-0199",
        image: "https://example.com/images/jazz.jpg",
        category: "Music",
        imported_from: null,
        is_locked: false,
        hidden_from_calendar: false,
        platforms: [
            makePlatformData("funcheapsf", "not_started", { tracking_code: 101 }),
            makePlatformData("dothebay", "in_progress", {
                tracking_code: 102,
                external_url: "https://dothebay.com/events/oakland-jazz",
            }),
            makePlatformData("indybay", "submitted", {
                tracking_code: 103,
                external_url: "https://www.indybay.org/newsitems/12345",
                published_url: "https://www.indybay.org/newsitems/12345",
                date_published: "2026-12-20T18:00:00Z",
                click_count: 17,
            }),
        ],
        date_fields: {
            start_datetime_local: "2027-01-11 19:30:00",
            event_date: "2027-01-11",
            event_year: "2027",
            event_month: "01",
            event_day: "11",
            event_time_24h: "19:30",
            event_hour_12: "7",
            event_minute: "30",
            event_ampm: "PM",
        },
        ...overrides,
    };
}
