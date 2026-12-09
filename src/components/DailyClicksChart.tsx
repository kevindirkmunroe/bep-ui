import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

import "./dailyClicksChart.css";

interface DailyClicks {
    day: string;
    clicks: number;
    moving_average: number;
}

interface DailyClicksChartProps {
    data: DailyClicks[];
}

export default function DailyClicksChart({
                                             data
                                         }: DailyClicksChartProps) {

    return (
        <div className="daily-clicks-chart">
            <ResponsiveContainer width="100%" height={320}>
                <LineChart
                    data={data}
                    margin={{
                        top: 15,
                        right: 20,
                        left: 0,
                        bottom: 10
                    }}
                >
                    <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e5e7eb"
                    />

                    <XAxis
                        dataKey="day"
                        tickFormatter={(day: string) =>
                            day.slice(5).replace("-", "/")
                        }
                        tick={{ fontSize: 12 }}
                        minTickGap={25}
                    />

                    <YAxis
                        allowDecimals={false}
                        domain={[0, "auto"]}
                        tick={{ fontSize: 12 }}
                    />

                    <Tooltip
                        formatter={(value) =>
                            Number(value).toFixed(0)
                        }
                    />

                    <Legend />

                    <Line
                        type="linear"
                        dataKey="clicks"
                        name="Daily Clicks"
                        stroke="#94a3b8"
                        strokeWidth={1.5}
                        dot={data.length <= 30}
                        activeDot={{ r: 5 }}
                    />

                    <Line
                        type="linear"
                        dataKey="moving_average"
                        name="7-Day Moving Average"
                        stroke="#d05c25"
                        strokeWidth={3}
                        dot={false}
                        activeDot={{ r: 5 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
