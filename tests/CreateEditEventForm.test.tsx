import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreateEditEventForm from "../src/components/dashboard/CreateEditEventForm";
import type { EventDetail } from "../src/components/dashboard/events/eventDetailTypes.interface";
import { formatDateTimeLocal } from "../src/utils/DateTime";
import { api } from "../src/utils/api";
import { makeEvent, makeFutureIso, makePastIso } from "./fixtures/events";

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

interface RenderFormOptions {
    userId?: string;
    event?: EventDetail;
    initialDate?: Date | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

function renderForm({
    userId = "user-123",
    event,
    initialDate = null,
    onSuccess = vi.fn(),
    onCancel = vi.fn(),
}: RenderFormOptions = {}) {
    const view = render(
        <MemoryRouter initialEntries={[`/dashboard/${userId}/events`]}>
            <Routes>
                <Route
                    path="/dashboard/:userId/events"
                    element={
                        <CreateEditEventForm
                            userId={userId}
                            event={event}
                            initialDate={initialDate}
                            onSuccess={onSuccess}
                            onCancel={onCancel}
                        />
                    }
                />
            </Routes>
        </MemoryRouter>
    );
    return { ...view, onSuccess, onCancel };
}

async function selectFavoriteImage(user: ReturnType<typeof userEvent.setup>, name = "Jazz Poster") {
    await user.click(screen.getByRole("img", { name: "Cover Photo" }));
    const rowText = await screen.findByText(name);
    await user.click(rowText);
    await user.click(screen.getByRole("button", { name: "Done" }));
}

describe("CreateEditEventForm", () => {
    beforeEach(() => {
        mockedApi.get.mockResolvedValue({
            data: {
                images: [
                    {
                        name: "Jazz Poster",
                        url: "https://example.com/images/jazz-poster.jpg",
                    },
                ],
            },
        });
        mockedApi.post.mockResolvedValue({ data: { event_id: "evt-new" } });
        mockedApi.put.mockResolvedValue({ data: { event_id: "evt-100" } });
    });

    it("renders create mode with default zip code and submits a new event", async () => {
        const user = userEvent.setup();
        const futureValue = formatDateTimeLocal(makeFutureIso(10, 20, 0));
        const { onSuccess } = renderForm();

        expect(screen.getByRole("heading", { name: "New Event" })).toBeInTheDocument();
        expect(screen.getByLabelText("Zip Code")).toHaveValue("94101");

        await user.type(screen.getByLabelText("Your Name"), "Jordan Lee");
        await user.type(screen.getByLabelText("Email"), "jordan@example.com");
        await user.type(screen.getByLabelText("Event Title"), "Mission Comedy Night");
        await user.type(screen.getByLabelText("Location / Venue"), "Cobb's Comedy Club");
        await user.type(screen.getByLabelText("Start Date / Time"), futureValue);
        await user.type(screen.getByLabelText("Description"), "Stand-up showcase");
        await user.selectOptions(screen.getByLabelText("Category"), "Comedy");
        await user.type(screen.getByLabelText("Address"), "915 Columbus Ave");
        await user.clear(screen.getByLabelText("Zip Code"));
        await user.type(screen.getByLabelText("Zip Code"), "94133");
        await user.type(screen.getByLabelText("Price"), "20");
        await user.type(screen.getByLabelText("Organization"), "SF Comedy");
        await user.type(screen.getByPlaceholderText("Website"), "https://example.com/comedy");
        await user.type(screen.getByPlaceholderText("Phone"), "415-555-0100");
        await selectFavoriteImage(user);

        await user.click(screen.getByRole("button", { name: "Create Event" }));

        await waitFor(() => {
            expect(mockedApi.post).toHaveBeenCalledWith(
                "/users/user-123/events",
                expect.objectContaining({
                    name: "Jordan Lee",
                    email: "jordan@example.com",
                    title: "Mission Comedy Night",
                    location_name: "Cobb's Comedy Club",
                    start_datetime: futureValue,
                    description: "Stand-up showcase",
                    category: "Comedy",
                    address: "915 Columbus Ave",
                    zip: "94133",
                    price: "20",
                    organization: "SF Comedy",
                    website: "https://example.com/comedy",
                    phone: "415-555-0100",
                    image: "https://example.com/images/jazz-poster.jpg",
                    imported_from: "",
                })
            );
        });
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it("allows leaving optional price blank when creating an event", async () => {
        const user = userEvent.setup();
        const futureValue = formatDateTimeLocal(makeFutureIso(12, 18, 0));
        const { onSuccess } = renderForm();

        await user.type(screen.getByLabelText("Your Name"), "Jordan Lee");
        await user.type(screen.getByLabelText("Email"), "jordan@example.com");
        await user.type(screen.getByLabelText("Event Title"), "Free Park Meetup");
        await user.type(screen.getByLabelText("Start Date / Time"), futureValue);
        await user.selectOptions(screen.getByLabelText("Category"), "Community");
        await user.type(screen.getByLabelText("Address"), "100 Main St");
        await selectFavoriteImage(user);

        await user.click(screen.getByRole("button", { name: "Create Event" }));

        await waitFor(() => {
            expect(mockedApi.post).toHaveBeenCalledWith(
                "/users/user-123/events",
                expect.objectContaining({
                    title: "Free Park Meetup",
                    price: "",
                    website: "",
                    imported_from: "",
                })
            );
        });
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it("pre-populates fields in edit mode and sends PUT on save", async () => {
        const user = userEvent.setup();
        const existingEvent = makeEvent({
            event_id: "evt-edit-42",
            title: "Original Jazz Night",
            price: "30",
            image: "https://example.com/images/existing.jpg",
            imported_from: "https://www.eventbrite.com/e/original-jazz-42",
        });
        const { onSuccess } = renderForm({ event: existingEvent });

        expect(screen.getByRole("heading", { name: "Edit Event" })).toBeInTheDocument();
        expect(screen.getByLabelText("Event Title")).toHaveValue("Original Jazz Night");
        expect(screen.getByLabelText("Price")).toHaveValue("30");
        expect(screen.getByLabelText("Category")).toHaveValue("Music");
        expect(screen.getByPlaceholderText("Website")).toHaveValue(existingEvent.website);
        expect(screen.getByPlaceholderText("Imported From URI")).toHaveValue(
            existingEvent.imported_from
        );

        const titleInput = screen.getByLabelText("Event Title");
        await user.clear(titleInput);
        await user.type(titleInput, "Updated Jazz Night");
        const priceInput = screen.getByLabelText("Price");
        await user.clear(priceInput);
        await user.type(priceInput, "35");

        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        await waitFor(() => {
            expect(mockedApi.put).toHaveBeenCalledWith(
                "/events/evt-edit-42",
                expect.objectContaining({
                    title: "Updated Jazz Night",
                    price: "35",
                    image: "https://example.com/images/existing.jpg",
                    imported_from: "https://www.eventbrite.com/e/original-jazz-42",
                })
            );
        });
        expect(onSuccess).toHaveBeenCalledTimes(1);
    });

    it("validates required email format before submitting", async () => {
        const user = userEvent.setup();
        renderForm();

        await user.type(screen.getByLabelText("Email"), "not-an-email");
        await user.click(screen.getByRole("button", { name: "Create Event" }));

        expect(
            await screen.findByText('Invalid email: "not-an-email"')
        ).toBeInTheDocument();
        expect(mockedApi.post).not.toHaveBeenCalled();
    });

    it("validates category, start date/time, and address are required", async () => {
        const user = userEvent.setup();
        const futureValue = formatDateTimeLocal(makeFutureIso(10, 19, 0));
        renderForm();

        await user.type(screen.getByLabelText("Email"), "jordan@example.com");
        await user.click(screen.getByRole("button", { name: "Create Event" }));
        expect(await screen.findByText("No Category Selected")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "OK" }));

        await user.selectOptions(screen.getByLabelText("Category"), "Music");
        await user.click(screen.getByRole("button", { name: "Create Event" }));
        expect(await screen.findByText("Start Date / Time cannot be blank")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "OK" }));

        await user.type(screen.getByLabelText("Start Date / Time"), futureValue);
        await user.click(screen.getByRole("button", { name: "Create Event" }));
        expect(await screen.findByText("Address cannot be blank")).toBeInTheDocument();
        expect(mockedApi.post).not.toHaveBeenCalled();
    });

    it("validates optional website and imported_from URL formats", async () => {
        const user = userEvent.setup();
        const existingEvent = makeEvent({
            website: "invalid-url",
            imported_from: null,
        });
        renderForm({ event: existingEvent });

        await user.click(screen.getByRole("button", { name: "Save Changes" }));
        expect(
            await screen.findByText('Invalid Website: "invalid-url"')
        ).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "OK" }));

        const websiteInput = screen.getByPlaceholderText("Website");
        await user.clear(websiteInput);
        await user.type(websiteInput, "https://example.com/valid");
        await user.type(screen.getByPlaceholderText("Imported From URI"), "ftp://bad.example");

        await user.click(screen.getByRole("button", { name: "Save Changes" }));
        expect(
            await screen.findByText('Invalid Import URL: "ftp://bad.example"')
        ).toBeInTheDocument();
        expect(mockedApi.put).not.toHaveBeenCalled();
    });

    it("requires a cover image before submitting", async () => {
        const user = userEvent.setup();
        const eventWithoutImage = makeEvent({ image: "" });
        renderForm({ event: eventWithoutImage });

        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        expect(
            await screen.findByText("Please Upload an Event Cover Image to Continue.")
        ).toBeInTheDocument();
        expect(mockedApi.put).not.toHaveBeenCalled();
    });

    it("rejects a start date earlier than today", async () => {
        const user = userEvent.setup();
        const pastEvent = makeEvent({ start_datetime: makePastIso(7, 19, 0) });
        renderForm({ event: pastEvent });

        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        expect(
            await screen.findByText(/Please select a Start Date older than Today/i)
        ).toBeInTheDocument();
        expect(mockedApi.put).not.toHaveBeenCalled();
    });

    it("shows an error dialog when the API request fails", async () => {
        const user = userEvent.setup();
        const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        mockedApi.put.mockRejectedValueOnce(new Error("Network failure"));
        const { onSuccess } = renderForm({ event: makeEvent() });

        await user.click(screen.getByRole("button", { name: "Save Changes" }));

        expect(await screen.findByText("Failed to create event")).toBeInTheDocument();
        expect(onSuccess).not.toHaveBeenCalled();
        consoleErrorSpy.mockRestore();
    });

    it("calls onCancel when Cancel button is clicked", async () => {
        const user = userEvent.setup();
        const { onCancel } = renderForm();

        await user.click(screen.getByRole("button", { name: "Cancel" }));
        expect(onCancel).toHaveBeenCalledTimes(1);
    });
});
