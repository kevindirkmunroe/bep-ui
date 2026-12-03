import {Platform} from "./platformTypes.interface";

const PLATFORM_URLS: Record<Platform, string> = {
    funcheapsf: "https://sf.funcheap.com/submit-form",
    visitoakland: "https://www.visitoakland.com/events/submit-an-event/",
    sfstation: "https://www.sfstation.com/event/add",
    indybay: "https://www.indybay.org/calendar/event_add.php",
    dothebay: "https://dothebay.com/events/new",
    sfweekly: "https://www.sfweekly.com/local-events/",
    eastbaymagazine: "https://hub.cityspark.com/Event/Submission/EastBayMagazine",
    eastbaytimes: "https://hub.cityspark.com/Event/Submission/EastBayTimes",
    patch: "https://patch.com/compose/event",
    metrosiliconvalley: "https://hub.cityspark.com/Event/Submission/MetroSiliconValley",
    bayarearegistry: "https://bayarearegistry.com/submit-an-event-3/"
};

export function getPlatformUrl(platform: Platform){
    return PLATFORM_URLS[platform];
}

export const getPlatformFromUrl = (url: string): Platform | undefined => {
    return (Object.keys(PLATFORM_URLS) as Platform[])
        .find(k => PLATFORM_URLS[k] === url);
}
