import { useEffect, useState } from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    LabelList
} from "recharts";
import './platformClicksChart.css';
import {api} from "../utils/api";

interface PlatformClicks {
    platform: string;
    click_count: number;
    click_percentage: number;
}

const platformNames: Record<string, string> = {
    funcheapsf: "Funcheap SF",
    dothebay: "DoTheBay",
    sfweekly: "SF Weekly",
    diablomagazine: "Diablo Magazine",
    sfstation: "SF Station",
    visitoakland: "Visit Oakland",
    indybay: "IndyBay",
    eastbaymagazine: "East Bay Magazine",
    eastbaytimes: "East Bay Times",
    patch: "Patch",
    metrosiliconvalley: "Metro Silicon Valley",
    airhorn_calendar: "⭐️Airhorn"
};

const LOCAL_PLATFORMS: string[] = ["funcheapsf", "dothebay", "sfweekly", "sfstation", "visitoakland", "airhorn_calendar", "indybay"];
const SYNDICATED_PLATFORMS: string[] = ["diablomagazine", "eastbaymagazine", "eastbaytimes", "patch", "metrosiliconvalley"];

interface PlatformClicksChartProps{
    title: string;
    userId?: string;
    window?: number;
}

export default function PlatformClicksChart({title, userId, window} : PlatformClicksChartProps) {
    const [data, setData] = useState<PlatformClicks[]>([]);
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_BASE_URL || "";

    let endpoint = `${API_URL}/admin/analytics/platform-clicks` + (userId? `/${userId}` : '');
    endpoint = endpoint + (window? "?window=30" : "");

    useEffect(() => {
        api.get(endpoint)
            .then(res => {
                if (!(res.status === 200)) {
                    throw new Error("Failed to load platform clicks");
                }

                return res.data;
            })
            .then(rows => {
                setData(
                    rows.map((row: PlatformClicks) => ({
                        ...row,
                        click_count: Number(row.click_count),
                        click_percentage: Number(row.click_percentage)
                    }))
                );
            })
            .catch(err => {
                console.error("Error loading platform clicks:", err);
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    if (loading) {
        return <div>Loading click data...</div>;
    }

    if (data.length === 0) {
        return <div>No click data yet.</div>;
    }

    const getTotalPlatformClicks = () => {
        return data.reduce((sum, item) => sum + item.click_count, 0 )
    }

    const getLocalPlatformClicks = () => {
        return data
            .filter(item => LOCAL_PLATFORMS.includes(item.platform))
            .reduce((sum, item) => sum + item.click_count, 0 )
    }

    const getSyndicatedPlatformClicks = () => {
        return data
            .filter(item => SYNDICATED_PLATFORMS.includes(item.platform))
            .reduce((sum, item) => sum + item.click_count, 0 )
    }

    return (
        <div className="platform-clicks-chart">
            <strong>{title}</strong>
            <div style={{display: "flex", flexDirection: "column", alignItems:"center", width: "100%"}}>
                <div style={{width:"40%", padding: "4px", marginTop: "9px", marginBottom: "6px", backgroundColor: "#FFFFF0" , border: "1px solid black"}}>
                    <div style={{display: "flex", padding: "4px", flexDirection: "row", justifyContent: "space-between"}}>
                        <div style={{padding:"4px"}}>Total:</div>
                        <strong style={{fontSize:"40px"}}>{getTotalPlatformClicks()}</strong>
                    </div>
                    <div style={{display: "flex", flexDirection: "row", justifyContent: "space-between"}}>
                        <div style={{padding:"4px"}}>Local:</div>
                        <div style={{display: "flex", flexDirection: "row"}}>
                            <strong style={{fontSize:"20px"}}>{getLocalPlatformClicks()}&nbsp;/</strong>
                            <i>&nbsp;{((getLocalPlatformClicks() / getTotalPlatformClicks()) * 100).toFixed(2)}%</i>
                        </div>
                    </div>
                    <div style={{display: "flex", flexDirection: "row", justifyContent: "space-between"}}>
                        <div style={{padding:"4px"}}>Syndicated:</div>
                        <div style={{display: "flex", flexDirection: "row"}}>
                            <strong style={{fontSize:"20px"}}>{getSyndicatedPlatformClicks()}&nbsp;/</strong>
                            <i>&nbsp;{((getSyndicatedPlatformClicks() / getTotalPlatformClicks()) * 100).toFixed(2)}%</i>
                        </div>
                    </div>
                </div>
            </div>

            <ResponsiveContainer
                width="100%"
                height={Math.max(250, data.length * 48)}
            >
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{
                        top: 10,
                        right: 90,
                        bottom: 10,
                        left: 20
                    }}
                >
                    <XAxis
                        type="number"
                        domain={[0, 100]}
                        tickFormatter={(value) => `${value}%`}
                    />

                    <YAxis
                        type="category"
                        dataKey="platform"
                        width={110}
                        tickFormatter={(platform) =>
                            platformNames[platform] ?? platform
                        }
                    />

                    <Tooltip
                        formatter={(value, _name, props) => [
                            `${props.payload.click_count} clicks (${value}%)`,
                            "Click Share"
                        ]}
                    />

                    <Bar
                        dataKey="click_percentage"
                        name="Click Share"
                    >
                        <LabelList
                            dataKey="click_count"
                            position="right"
                            formatter={(value: number) =>
                                `${value} click${value === 1 ? "" : "s"}`
                            }
                        />
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
