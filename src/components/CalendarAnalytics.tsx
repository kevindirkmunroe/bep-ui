import "./calendarAnalytics.css";

export default function CalendarAnalytics() {
    return (
        <div className="calendar-analytics">
            <iframe
                title="Airhorn Calendar Analytics"
                src={import.meta.env.VITE_LOOKER_STUDIO_URL}
                allowFullScreen
            />
        </div>
    );
}
