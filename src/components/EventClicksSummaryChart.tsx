import {useEffect, useState} from "react";
import {api} from "../utils/api";

interface ChartSummary {
    averageClicksTopTen: number;
    averageClicksAll: number;
    medianClicksAll: number;
}

interface EventClicksSummaryChartProps {
    title: string;
    user_id?: string;
    timeWindow?: string;
}

export function EventClicksSummaryChart({
                                            title,
                                            user_id,
                                            timeWindow,
                                        }: EventClicksSummaryChartProps){

    const controller = new AbortController();
    const API_URL = import.meta.env.VITE_API_BASE_URL || "";

    const [summary, setSummary] = useState<ChartSummary>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {

        async function fetchEventClicksSummary() {
            setLoading(true);

            let summaryEndpoint = user_id
                ? `${API_URL}/admin/analytics/event-clicks-summary/${encodeURIComponent(user_id)}`
                : `${API_URL}/admin/analytics/event-clicks-summary`;
            summaryEndpoint = summaryEndpoint + (timeWindow ? "?window=30" : "");

            try {

                const summaryResponse = await api.get(summaryEndpoint, {
                    signal: controller.signal
                });

                if (!(summaryResponse.status === 200)) {
                    throw new Error(
                        `Failed to load event  summary clicks (${summaryResponse.status})`
                    );
                }
                setSummary(summaryResponse.data);

            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load event clicks"
                    );
                }
            }finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        fetchEventClicksSummary();
    }, [])

    if (loading) {
        return <p>Loading event clicks summary...</p>;
    }

    if (error) {
        return <p style={{ color: "red" }}>{error}</p>;
    }

    if (summary === null) {
        return <p>No event clicks summary available.</p>;
    }

    return (
        <div style={{display: "flex", flexDirection:"column"}}>
            <p style={{fontSize:"40px"}}>{title}</p>
            <div style={{display: "flex", flexDirection: "row", alignItems:"center", width: "100%"}}>
                <div style={{width:"30%", padding: "4px", marginTop: "9px", marginBottom: "6px", backgroundColor: "#FFFFF0" , border: "1px solid black"}}>
                    <div style={{padding:"4px"}}>Avg Clicks/Event (Top 10):</div>
                    <strong style={{fontSize:"40px"}}>{Math.round(summary.averageClicksTopTen * 100) / 100}</strong>
                </div>
                <div style={{width:"30%", padding: "4px", marginTop: "9px", marginBottom: "6px", backgroundColor: "#FFFFF0" , border: "1px solid black"}}>
                    <div style={{padding:"4px"}}>Avg Clicks/Event:</div>
                    <strong style={{fontSize:"40px"}}>{Math.round(summary.averageClicksAll * 100) / 100}</strong>
                </div>
                <div style={{width:"30%", padding: "4px", marginTop: "9px", marginBottom: "6px", backgroundColor: "#FFFFF0" , border: "1px solid black"}}>
                    <div style={{padding:"4px"}}>Median Clicks/Event:</div>
                    <strong style={{fontSize:"40px"}}>{Math.round(summary.medianClicksAll * 100) / 100}</strong>
                </div>
            </div>
        </div>
    )
}
