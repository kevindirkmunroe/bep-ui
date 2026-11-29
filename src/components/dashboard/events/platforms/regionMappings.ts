const VISITOAKLAND_ZIP_TO_DISTRICT: Record<string, string> = {
    "94601": "Fruitvale",
    "94602": "Dimond District",
    "94603": "East Oakland",
    "94605": "East Oakland",
    "94606": "Lake Merritt",
    "94607": "West Oakland",
    "94608": "North Oakland",
    "94609": "Temescal",
    "94610": "Grand Lake",
    "94611": "Montclair Village/Oakland Hills",
    "94612": "Downtown",
    "94613": "East Oakland",
    "94615": "Airport District",
    "94617": "Airport District",
    "94618": "Rockridge",
    "94619": "Laurel District",
    "94621": "East Oakland",
    "94705": "Rockridge"
};

export function zipToVisitOaklandDistrict(zip: string) {
    return VISITOAKLAND_ZIP_TO_DISTRICT[zip] || "Outside of Oakland";
}
