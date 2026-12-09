import {useEffect, useState} from "react";
import {api} from "../utils/api";
import TimeWindowSelect from "./TimeWindowSelect";
import DailyClicksChart from "./DailyClicksChart";

export default function EngagementAnalyticsChart(){

    interface DailyClicks {
        day: string;
        clicks: number;
        moving_average?: number;
    }

    const [dailyClicks, setDailyClicks] = useState<DailyClicks[]| undefined>(undefined);
    const [timeWindow, setTimeWindow] = useState<number|null>(7);

    const augmentWithMovingAverages = (input: DailyClicks[]) => {
        const windowSize = 7;
        let sum = 0;

        input.forEach((c, idx) => {
            sum += c.clicks;

            if (idx >= windowSize) {
                sum -= input[idx - windowSize].clicks;
            }

            c.moving_average = sum / Math.min(idx + 1, windowSize);
        });

        return input;
    };

    const MOVING_AVERAGE_WINDOW = 7;
    const LOOKBACK = MOVING_AVERAGE_WINDOW - 1;

    useEffect(() => {

        const getDailyClicks = async () => {
            const retrievalWindow = timeWindow === null
                ? null
                : timeWindow + LOOKBACK;

            const endpoint = `/admin/analytics/daily-clicks${retrievalWindow? `?window=${retrievalWindow}` :  ""}`;
            const result = await api.get(endpoint);
            const rows = result.data;

            const augmented = augmentWithMovingAverages(rows);

            const final = timeWindow === null
                ? augmented
                : augmented.slice(-timeWindow);

            setDailyClicks(final);
        }

        getDailyClicks();

    }, [timeWindow]);

    if(dailyClicks === undefined) return (<strong>Nothing Loaded</strong>);
        return(
        <div>
            <div style={{padding: "8px"}}>
                <TimeWindowSelect value={timeWindow} onChange={setTimeWindow} />
            </div>
            <DailyClicksChart data={dailyClicks} />
        </div>
    )
}
