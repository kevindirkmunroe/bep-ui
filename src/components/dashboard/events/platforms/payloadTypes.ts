import {
    DoTheBayPayload,
    FunCheapPayload,
    IndyBayPayload,
    SFStationPayload,
    VisitOaklandPayload,
    EvvntPayload,
    CitySparkPayload,
    PatchPayload,
} from "./payloadTypes.interface";

export type PlatformPayload =
    DoTheBayPayload
    | IndyBayPayload
    | FunCheapPayload
    | SFStationPayload
    | VisitOaklandPayload
    | EvvntPayload
    | CitySparkPayload
    | PatchPayload
