import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../utils/api";
import "./favoriteVenue.css";

export interface FavoriteImageType {
    name: string;
    url: string;
}

interface FavoriteImageProps {
    onSelect?: (image: FavoriteImageType) => void;
    onClose: () => void;
}

interface FavoritesResponse {
    images?: FavoriteImageType[];
}

export default function FavoriteImage({ onSelect, onClose }: FavoriteImageProps) {
    const { userId } = useParams<{ userId: string }>();
    const [images, setImages] = useState<FavoriteImageType[]>([]);
    const [selectedImage, setSelectedImage] = useState<FavoriteImageType | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setSelectedImage(null);

        if (!userId) {
            setError("Missing user ID.");
            setLoading(false);
            return;
        }

        async function loadImages() {
            try {
                const { data } = await api.get<FavoritesResponse>(
                    `/users/${userId}/favorites`
                );
                if (active) setImages(data.images ?? []);
            } catch (err) {
                if (active) setError("Unable to load favorite images.");
            } finally {
                if (active) setLoading(false);
            }
        }

        void loadImages();
        return () => { active = false; };
    }, [userId]);

    const selectImage = (image: FavoriteImageType) => {
        setSelectedImage(image);
        onSelect?.(image);
    };

    if (loading) return <div>Loading favorite images...</div>;
    if (error) return <p role="alert">{error}</p>;

    return (
        <div className="favorite-image">
            <h3>Favorite Images</h3>
            <strong>Selected: </strong>{selectedImage?.name}
            <button className="btn btn-secondary" style={{margin: "8px"}} onClick={() => {onSelect?.(selectedImage); onClose()}}>Done</button>
            {images.length === 0 ? (
                <p>No favorite images saved.</p>
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                        <tr>
                            <th style={{ textAlign: "left" }}>Name</th>
                            <th style={{ textAlign: "left" }}>URL</th>
                            <th style={{ textAlign: "left" }}>Image Preview</th>
                        </tr>
                        </thead>
                        <tbody>
                        {images.map((image, index) => {
                            const selected = selectedImage === image;
                            return (
                                <tr
                                    key={`${image.name}-${index}`}
                                    onClick={() => selectImage(image)}
                                    onKeyDown={e => {
                                        if (e.target === e.currentTarget &&
                                            (e.key === "Enter" || e.key === " ")) {
                                            e.preventDefault();
                                            selectImage(image);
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
                                        {image.name}
                                    </td>
                                    <td style={{ padding: "12px", overflowWrap: "anywhere" }}>
                                        {image.url}
                                    </td>
                                    <td style={{ padding: "8px" }}>
                                        {image.url ? (
                                            <img
                                                src={image.url}
                                                alt={image.name || "Favorite image preview"}
                                                loading="lazy"
                                                style={{
                                                    width: "120px",
                                                    height: "90px",
                                                    objectFit: "cover",
                                                    borderRadius: 6
                                                }}
                                            />
                                        ) : (
                                            <span>No image URL</span>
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
