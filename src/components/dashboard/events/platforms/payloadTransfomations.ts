import {
    CitySparkPayload,
    DoTheBayPayload,
    FunCheapPayload,
    IndyBayPayload,
    PatchPayload,
    PayloadTransformation,
    SFStationPayload,
    SFWeeklyPayload,
    VisitOaklandPayload,
    BayAreaRegistryPayload
} from "./payloadTypes.interface";
import {api} from "../../../../utils/api";
import {parseAddress} from "../../../../utils/Address";
import {Platform} from "./platformTypes.interface";
import {zipToVisitOaklandDistrict} from "./regionMappings";

type PayloadTransformationMap = Record<Platform, PayloadTransformation>;

const indybayTransformation : PayloadTransformation = async (event, platform) : Promise<IndyBayPayload> => {
    let region = "California"; // default to California
     console.log("[payloadTransformations] zip=" + event.zip + ",platform=" + platform);
    try{
        const res = await api.get(`/mapRegion`,
            {
                params: {
                    zip: event.zip, platform: platform
                }
            });
        region = res.data.region;
    }catch(err){
        console.log(`Error fetching City: ${err}`);
    }

    return {
        name: event.name,
        email: event.email,
        title: event.title,
        phone: event.phone,
        topic: 'Arts + Action',
        event_type: 'other',
        description: event.description,
        date: event.start_datetime,
        location: event.location_name,
        region: region,
    };
}

const funcheapsfTransformation: PayloadTransformation = async (event, platform) : Promise<FunCheapPayload> => {
    let region = "San Francisco"; // default to SF
    try{
        const res = await api.get(`/mapRegion`,
            {
                params: {
                    zip: event.zip?.toString(), platform: platform
                }
            });
        region = res.data.region;
    }catch(err){
        console.log(`Error fetching City: ${err}`);
    }

    return {
        title: event.price === "Free"
            ? `Free: ${event.title}`
            : event.title,
        description: event.description,
        date: event.start_datetime,
        location: event.location_name,
        name: event.name,
        organization: event.organization,
        email: event.email,
        phone: event.phone,
        website: event.website,
        address: event.address,
        region: region,
        category: event.category,
    };
}

const sfstationTransformation: PayloadTransformation = async (event, platform) : Promise<SFStationPayload> => {
    return {
        title: event.title,
        description: event.description,
        date: event.start_datetime,
        location: event.location_name,
        ticket_link : event.website,
        category: event.category,
    };
}

const patchTransformation: PayloadTransformation = async (event, platform) : Promise<PatchPayload> => {
    return {
        title: event.title,
        description: event.description,
        date: event.start_datetime,
        link : event.website,
    };
}

const citySparkTransformation: PayloadTransformation = async (event, platform) : Promise<CitySparkPayload> => {
    return {
        name: event.name,
        email: event.email,
        title: event.title,
        description: event.description,
        date: event.start_datetime,
        location: event.location_name,
        category: event.category,
        address_fields: parseAddress(event.address || "")
    };
}

const dothebayTransformation: PayloadTransformation = async (event, platform) : Promise<DoTheBayPayload> => {
    return {
        name: event.name,
        email: event.email,
        title: event.title,
        description: event.description,
        date: event.start_datetime,
        venue: event.location_name,
        ticket_url : event.website,
        category: event.category,
    };
}

// TODO: SFWeekly is done by hand, these might as well be dummy values
const sfweeklyTransformation: PayloadTransformation = async (event, platform) : Promise<SFWeeklyPayload> => {
    return {
        name: event.name,
        email: event.email,
        title: event.title,
        description: event.description,
        date: event.start_datetime,
        short_description: "",
        event_type: "",
        location: "",
        region: ""
    };
}

// TODO: BayAreaRegistry is done by hand, these might as well be dummy values
const bayAreaRegistryTransformation: PayloadTransformation = async (event, platform) : Promise<SFWeeklyPayload> => {
    return {
        name: event.name,
        email: event.email,
        title: event.title,
        description: event.description,
        date: event.start_datetime,
        short_description: "",
        event_type: "",
        location: event.location_name,
        region: ""
    };
}

const visitOaklandTransformation: PayloadTransformation = async (event, platform) : Promise<VisitOaklandPayload> => {
    const zip: string = event.zip || '';
    let region = zipToVisitOaklandDistrict(zip);
    let city = null;
    try{console.log(`calling mapCity with zip ${event.zip}`);
        const res = await api.get(`/mapCity`,
            {
                params: {
                    zip: event.zip?.toString(), platform: platform
                }
            });
        console.log(`MapCity res=${JSON.stringify(res.data)}`);
        city = res.data.city;
    }catch(err){
        console.log(`[PlatformRow] Error fetching City: ${err}`);
    }
    console.log(`[PlatformRow] zip: ${event.zip}, city: ${city}`);
    return {
        name: event.name,
        address: event.address,
        email: event.email,
        title: event.title,
        phone: event.phone,
        price: event.price,
        zip: event.zip,
        organization: event.organization,
        website: event.website,
        description: event.description,
        date: event.start_datetime,
        location_name: event.location_name,
        region: region,
        category: event.category,
        city: city
    };
}

export const PAYLOAD_TRANSFORMATIONS : PayloadTransformationMap = {
    indybay: indybayTransformation,
    funcheapsf: funcheapsfTransformation,
    sfstation: sfstationTransformation,
    visitoakland: visitOaklandTransformation,
    dothebay: dothebayTransformation,
    sfweekly: sfweeklyTransformation,
    eastbaymagazine: citySparkTransformation,
    eastbaytimes: citySparkTransformation,
    metrosiliconvalley: citySparkTransformation,
    patch: patchTransformation,
    bayarearegistry: bayAreaRegistryTransformation
}
