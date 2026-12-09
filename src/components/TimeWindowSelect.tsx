import React, { useState } from "react";

export const TIME_WINDOWS = [
    { label: "Last 7 days", value: 7 },
    { label: "Last 30 days", value: 30 },
    { label: "Last 90 days", value: 90 },
    { label: "Last 180 days", value: 180 },
    { label: "Last 365 days", value: 365 },
    { label: "All time", value: null }
];

export default function TimeWindowSelect({ value, onChange }) {
    // HTML <select> elements convert values to strings, so we map null to ""
    const selectValue = value === null ? "" : String(value);

    const handleChange = (e) => {
        const rawValue = e.target.value;
        // Convert back to null or a number before passing up
        const parsedValue = rawValue === "" ? null : Number(rawValue);
        onChange(parsedValue);
    };

    return (
        <div style={{ display: "inline-flex", flexDirection: "row", gap: "4px" }}>
            <select
                id="time-window-select"
                value={selectValue}
                onChange={handleChange}
                style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #ccc",
                    fontSize: "14px",
                    backgroundColor: "#fff",
                    cursor: "pointer",
                }}
            >
                {TIME_WINDOWS.map((option) => (
                    <option
                        key={option.label}
                        value={option.value === null ? "" : option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
