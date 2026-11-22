import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../utils/api";
import "./favoriteVenue.css";

export interface FavoriteVenueType {
    name: string;
    address: string;
    zip: string;
    region: string;
}

interface FavoriteVenueProps {
    onSelect?: (venue: FavoriteVenueType) => void;
    onClose: () => void;
}

interface FavoritesResponse {
    venues?: FavoriteVenueType[];
}

export default function FavoriteVenue({ onSelect, onClose }: FavoriteVenueProps) {
    const { userId } = useParams<{ userId: string }>();
    const [venues, setVenues] = useState<FavoriteVenueType[]>([]);
    const [selectedVenue, setSelectedVenue] = useState<FavoriteVenueType | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setSelectedVenue(null);

        if (!userId) {
            setError("Missing user ID.");
            setLoading(false);
            return;
        }

        async function loadVenues() {
            try {
                const { data } = await api.get<FavoritesResponse>(
                    `/users/${userId}/favorites`
                );
                if (active) setVenues(data.venues ?? []);
            } catch (err) {
                if (active) setError("Unable to load favorite venues.");
            } finally {
                if (active) setLoading(false);
            }
        }

        void loadVenues();
        return () => { active = false; };
    }, [userId]);

    const selectVenue = (venue: FavoriteVenueType) => {
        setSelectedVenue(venue);
        onSelect?.(venue);
    };

    const mapAddress = (venue: FavoriteVenueType) =>
        [venue.address, venue.zip].filter(Boolean).join(", ");

    if (loading) return <div>Loading favorite venues...</div>;
    if (error) return <p role="alert">{error}</p>;

    return (
        <div className="favorite-venue">
            <h3>Favorite Venues</h3>
            <strong>Selected: </strong>{selectedVenue?.name}
            <button className="btn btn-secondary" onClick={() => {onSelect?.(selectedVenue); onClose()}}>Done</button>
            {venues.length === 0 ? (
                <p>No favorite venues saved.</p>
            ) : (
                <div className="table-container" style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                        <tr>
                            <th style={{ textAlign: "left" }}>Venue Name</th>
                            <th style={{ textAlign: "left" }}>Address</th>
                            <th style={{ textAlign: "left" }}>Map</th>
                        </tr>
                        </thead>
                        <tbody>
                        {venues.map((venue, index) => {
                            const selected = selectedVenue === venue;
                            const address = mapAddress(venue);
                            return (
                                <tr
                                    key={`${venue.name}-${index}`}
                                    onClick={() => selectVenue(venue)}
                                    onKeyDown={e => {
                                        if (e.target === e.currentTarget &&
                                            (e.key === "Enter" || e.key === " ")) {
                                            e.preventDefault();
                                            selectVenue(venue);
                                        }
                                    }}
                                    tabIndex={0}
                                    aria-selected={selected}
                                    style={{
                                        cursor: "pointer",
                                        backgroundColor: selected ? "#e7f1ff" : "transparent",
                                        borderBottom: "1px solid #ddd"
                                    }}
                                >
                                    <td style={{ padding: "12px", fontWeight: selected ? 700 : 400 }}>
                                        {venue.name}
                                    </td>
                                    <td style={{ padding: "12px" }}>
                                        {venue.address}
                                        {venue.zip && !venue.address.includes(venue.zip)
                                            ? ` ${venue.zip}` : ""}
                                        {venue.region && <div style={{ color: "#666" }}>{venue.region}</div>}
                                    </td>
                                    <td style={{ padding: "8px" }}>
                                        {address ? (
                                            <iframe
                                                title={`Map of ${venue.name}`}
                                                src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
                                                width="240"
                                                height="150"
                                                loading="lazy"
                                                referrerPolicy="no-referrer-when-downgrade"
                                                style={{ border: 0, borderRadius: 6, maxWidth: "100%" }}
                                            />
                                        ) : (
                                            <span>No address</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
