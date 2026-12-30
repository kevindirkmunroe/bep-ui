import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "../src/components/dashboard/Dashboard";
import { ActiveEventsPage } from "../src/components/dashboard/events/ActiveEventsPage";
import PromoteCompleteDashboard from "../src/components/dashboard/events/PromoteCompleteDashboard";
import { UserContext } from "../src/UserContext";
import { api } from "../src/utils/api";
import { makeEvent, makeFutureIso, makePastIso, makeUser } from "./fixtures/events";

vi.mock("../src/utils/api", () => ({
    api: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}));

const mockedApi = vi.mocked(api);

function renderDashboard(initialEntry = "/dashboard/user-123/events") {
    const user = makeUser();
    const userContextValue = {
        user,
        setUser: vi.fn(),
        setUserEventCount: vi.fn(),
        setUserTotalEventCount: vi.fn(),
        setUserPromoteEventCount: vi.fn(),
        loading: false,
    };

    return render(
        <UserContext.Provider value={userContextValue}>
            <MemoryRouter initialEntries={[initialEntry]}>
                <Routes>
                    <Route path="/dashboard/:userId" element={<Dashboard />}>
                        <Route path="events" element={<ActiveEventsPage />} />
                    </Route>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route
                        path="/dashboard/:userId/events/:eventId/status"
                        element={<PromoteCompleteDashboard />}
                    />
                </Routes>
            </MemoryRouter>
        </UserContext.Provider>
    );
}

describe("Dashboard & Event List", () => {
    beforeEach(() => {
        mockedApi.get.mockResolvedValue({ data: { data: [] } });
    });

    it("shows loading state when userId route param is missing", () => {
        renderDashboard("/dashboard");
        expect(screen.getByText("Loading...")).toBeInTheDocument();
    });

    it("shows loading state on PromoteCompleteDashboard while event details are fetching", async () => {
        const event = makeEvent();
        let resolveEvent: ((value: unknown) => void) | undefined;
        mockedApi.get
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveEvent = resolve;
                    })
            )
            .mockResolvedValue({ data: event });

        renderDashboard("/dashboard/user-123/events/evt-100/status");
        expect(screen.getByText("Loading...")).toBeInTheDocument();

        resolveEvent?.({ data: event });

        expect(await screen.findByText("Event ID: evt-100")).toBeInTheDocument();
        expect(screen.getAllByText("Oakland Jazz Night").length).toBeGreaterThanOrEqual(1);
    });

    it("renders empty state when API returns no events", async () => {
        mockedApi.get.mockResolvedValueOnce({ data: { data: [] } });

        renderDashboard();

        await waitFor(() => {
            expect(mockedApi.get).toHaveBeenCalledWith("/users/user-123/events");
        });
        expect(screen.getByText("No Active Events")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();
    });

    it("renders empty state when API returns 404", async () => {
        mockedApi.get.mockRejectedValueOnce({ response: { status: 404 } });

        renderDashboard();

        await waitFor(() => {
            expect(mockedApi.get).toHaveBeenCalledWith("/users/user-123/events");
        });
        expect(screen.getByText("No Active Events")).toBeInTheDocument();
    });

    it("handles API 500 error gracefully without crashing", async () => {
        const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        mockedApi.get.mockRejectedValueOnce({
            response: { status: 500 },
            message: "Internal Server Error",
        });

        renderDashboard();

        await waitFor(() => {
            expect(consoleErrorSpy).toHaveBeenCalledWith(
                "loadEvents failed",
                expect.objectContaining({ response: { status: 500 } })
            );
        });
        expect(screen.getByText("No Active Events")).toBeInTheDocument();
        consoleErrorSpy.mockRestore();
    });

    it("renders active and past events and transitions from pending to populated", async () => {
        const user = userEvent.setup();
        const upcomingEvent = makeEvent({
            event_id: "evt-upcoming",
            title: "SF Indie Showcase",
            location_name: "The Fillmore",
            price: "25",
            start_datetime: makeFutureIso(5, 20, 0),
            imported_from: "https://www.eventbrite.com/e/sf-indie-123",
        });
        const pastEvent = makeEvent({
            event_id: "evt-past",
            title: "Last Month Vinyl Night",
            price: "",
            start_datetime: makePastIso(10, 21, 0),
            imported_from: null,
        });

        let resolveRequest: ((value: unknown) => void) | undefined;
        mockedApi.get.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    resolveRequest = resolve;
                })
        );

        renderDashboard();
        expect(screen.getByText("No Active Events")).toBeInTheDocument();

        resolveRequest?.({ data: { data: [upcomingEvent, pastEvent] } });

        expect(await screen.findByText("SF Indie Showcase")).toBeInTheDocument();
        expect(screen.getByText("Last Month Vinyl Night")).toBeInTheDocument();
        expect(screen.queryByText("No Active Events")).not.toBeInTheDocument();

        // Expand the upcoming event summary to inspect details, price, and external link
        const toggleButtons = screen.getAllByRole("button", { name: "▲" });
        expect(toggleButtons[0]).toHaveAttribute("aria-expanded", "false");
        await user.click(toggleButtons[0]);

        expect(toggleButtons[0]).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByText("The Fillmore")).toBeInTheDocument();
        expect(screen.getByText("$25")).toBeInTheDocument();

        const externalLink = screen.getByRole("link", {
            name: "View original Eventbrite event",
        });
        expect(externalLink).toHaveAttribute(
            "href",
            "https://www.eventbrite.com/e/sf-indie-123"
        );
        expect(externalLink).toHaveAttribute("target", "_blank");
        expect(externalLink).toHaveAttribute("rel", "noopener noreferrer");

        // Expand the past event to verify blank price renders as Free/Unspecified
        await user.click(toggleButtons[1]);
        expect(screen.getByText("Free/Unspecified")).toBeInTheDocument();
    });

    it("opens and closes the New Event modal when clicking Add Event and Cancel", async () => {
        const user = userEvent.setup();
        renderDashboard();

        await waitFor(() => {
            expect(mockedApi.get).toHaveBeenCalledTimes(1);
        });

        await user.click(screen.getByRole("button", { name: /Add Event/i }));
        expect(screen.getByRole("heading", { name: "New Event" })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByRole("heading", { name: "New Event" })).not.toBeInTheDocument();
    });
});
