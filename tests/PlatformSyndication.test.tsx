import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventCompletionLog } from "../src/components/dashboard/events/EventCompletionLog";
import { getEventStatusFromPlatforms } from "../src/components/dashboard/events/EventStatus";
import { ColorProgressBar } from "../src/components/dashboard/events/platforms/ColorProgressBar";
import { PlatformList } from "../src/components/dashboard/events/platforms/PlatformList";
import { PlatformRow } from "../src/components/dashboard/events/platforms/PlatformRow";
import { api } from "../src/utils/api";
import { encode } from "../src/utils/Tracking";
import { makeEvent, makePlatformData } from "./fixtures/events";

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

describe("getEventStatusFromPlatforms", () => {
    it("returns not_started for empty or all not_started platforms", () => {
        expect(getEventStatusFromPlatforms(makeEvent({ platforms: [] }))).toBe("not_started");
        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [
                        makePlatformData("funcheapsf", "not_started"),
                        makePlatformData("dothebay", "not_started"),
                    ],
                })
            )
        ).toBe("not_started");
    });

    it("returns in_progress when any platform is in_progress, partially submitted, skipped, or error", () => {
        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [
                        makePlatformData("funcheapsf", "not_started"),
                        makePlatformData("dothebay", "in_progress"),
                    ],
                })
            )
        ).toBe("in_progress");

        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [
                        makePlatformData("funcheapsf", "not_started"),
                        makePlatformData("indybay", "submitted"),
                    ],
                })
            )
        ).toBe("in_progress");

        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [makePlatformData("dothebay", "skipped")],
                })
            )
        ).toBe("in_progress");

        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [makePlatformData("dothebay", "error")],
                })
            )
        ).toBe("in_progress");
    });

    it("returns submitted when all platforms are submitted", () => {
        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [
                        makePlatformData("funcheapsf", "submitted"),
                        makePlatformData("dothebay", "submitted"),
                    ],
                })
            )
        ).toBe("submitted");
    });

    it("returns published when any platform has status published", () => {
        expect(
            getEventStatusFromPlatforms(
                makeEvent({
                    platforms: [
                        makePlatformData("funcheapsf", "not_started"),
                        makePlatformData("dothebay", "published"),
                    ],
                })
            )
        ).toBe("published");
    });
});

describe("PlatformList and PlatformRow", () => {
    beforeEach(() => {
        mockedApi.get.mockResolvedValue({ data: { region: "East Bay" } });
        mockedApi.patch.mockResolvedValue({ data: {} });
    });

    it("renders platforms sorted alphabetically with not_started, in_progress, and submitted statuses", () => {
        const event = makeEvent({
            platforms: [
                makePlatformData("indybay", "submitted"),
                makePlatformData("funcheapsf", "not_started"),
                makePlatformData("dothebay", "in_progress"),
            ],
        });

        render(
            <PlatformList
                extensionInstalled={true}
                event={event}
                reload={vi.fn()}
                updatePlatformStatus={vi.fn()}
            />
        );

        const doTheBay = screen.getByText("Do The Bay");
        const funcheap = screen.getByText("Funcheap SF");
        const indybay = screen.getByText("IndyBay");

        expect(
            doTheBay.compareDocumentPosition(funcheap) & Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
        expect(
            funcheap.compareDocumentPosition(indybay) & Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();

        expect(screen.getByText(/🔴\s*Not Started/)).toBeInTheDocument();
        expect(screen.getByText(/🟠\s*Incomplete/)).toBeInTheDocument();
        expect(screen.getByText(/✅\s*Submitted/)).toBeInTheDocument();
    });

    it("marks platforms requiring authentication with a key indicator", () => {
        render(
            <PlatformRow
                event={makeEvent()}
                platformData={makePlatformData("sfstation", "not_started")}
                updatePlatformStatus={vi.fn()}
                reload={vi.fn()}
                extensionInstalled={true}
            />
        );

        expect(screen.getByText(/SF Station 🔑/)).toBeInTheDocument();
    });

    it("enables Autofill and disables Mark Submitted when status is not_started", () => {
        render(
            <PlatformRow
                event={makeEvent()}
                platformData={makePlatformData("funcheapsf", "not_started")}
                updatePlatformStatus={vi.fn()}
                reload={vi.fn()}
                extensionInstalled={true}
            />
        );

        expect(screen.getByRole("button", { name: /Autofill/i })).toBeEnabled();
        expect(screen.getByRole("button", { name: /Mark Submitted/i })).toBeDisabled();
    });

    it("disables both action buttons when Chrome extension is not installed", () => {
        render(
            <PlatformRow
                event={makeEvent()}
                platformData={makePlatformData("dothebay", "in_progress")}
                updatePlatformStatus={vi.fn()}
                reload={vi.fn()}
                extensionInstalled={false}
            />
        );

        expect(screen.getByRole("button", { name: /Autofill/i })).toBeDisabled();
        expect(screen.getByRole("button", { name: /Mark Submitted/i })).toBeDisabled();
    });

    it("sends external_url and in_progress status on Autofill click", async () => {
        const user = userEvent.setup();
        const event = makeEvent({
            event_id: "evt-55",
            website: "https://example.com/original-event",
        });
        const updatePlatformStatus = vi.fn();
        const reload = vi.fn().mockResolvedValue(undefined);

        render(
            <PlatformRow
                event={event}
                platformData={makePlatformData("funcheapsf", "not_started")}
                updatePlatformStatus={updatePlatformStatus}
                reload={reload}
                extensionInstalled={true}
            />
        );

        await user.click(screen.getByRole("button", { name: /Autofill/i }));

        await waitFor(() => {
            expect(mockedApi.patch).toHaveBeenCalledWith(
                "/events/evt-55/platforms/funcheapsf",
                expect.objectContaining({
                    external_url: "https://example.com/original-event",
                    status: "in_progress",
                })
            );
        });
        expect(updatePlatformStatus).toHaveBeenCalledWith("funcheapsf", "in_progress");
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it("patches status to submitted and reloads when Mark Submitted is clicked", async () => {
        const user = userEvent.setup();
        const event = makeEvent({ event_id: "evt-55" });
        const updatePlatformStatus = vi.fn();
        const reload = vi.fn().mockResolvedValue(undefined);

        render(
            <PlatformRow
                event={event}
                platformData={makePlatformData("dothebay", "in_progress")}
                updatePlatformStatus={updatePlatformStatus}
                reload={reload}
                extensionInstalled={true}
            />
        );

        await user.click(screen.getByRole("button", { name: /Mark Submitted/i }));

        await waitFor(() => {
            expect(mockedApi.patch).toHaveBeenCalledWith(
                "/events/evt-55/platforms/dothebay",
                { status: "submitted" }
            );
        });
        expect(updatePlatformStatus).toHaveBeenCalledWith("dothebay", "submitted");
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it("rolls back status to in_progress if Mark Submitted fails", async () => {
        const user = userEvent.setup();
        mockedApi.patch.mockRejectedValueOnce(new Error("Server error"));
        const updatePlatformStatus = vi.fn();

        render(
            <PlatformRow
                event={makeEvent({ event_id: "evt-55" })}
                platformData={makePlatformData("dothebay", "in_progress")}
                updatePlatformStatus={updatePlatformStatus}
                reload={vi.fn()}
                extensionInstalled={true}
            />
        );

        await user.click(screen.getByRole("button", { name: /Mark Submitted/i }));

        await waitFor(() => {
            expect(updatePlatformStatus).toHaveBeenNthCalledWith(1, "dothebay", "submitted");
            expect(updatePlatformStatus).toHaveBeenNthCalledWith(2, "dothebay", "in_progress");
        });
    });

    it("shows Re-Submit Event button when platform is submitted", () => {
        render(
            <PlatformRow
                event={makeEvent()}
                platformData={makePlatformData("indybay", "submitted")}
                updatePlatformStatus={vi.fn()}
                reload={vi.fn()}
                extensionInstalled={true}
            />
        );

        expect(screen.getByText(/Submitted/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Re-Submit Event/i })).toBeInTheDocument();
    });
});

describe("EventCompletionLog", () => {
    it("renders No Data when no platforms have been submitted", async () => {
        const event = makeEvent({
            platforms: [makePlatformData("funcheapsf", "not_started")],
        });
        mockedApi.get.mockResolvedValueOnce({ data: event });

        render(<EventCompletionLog event={event} />);

        expect(await screen.findByText("No Data")).toBeInTheDocument();
    });

    it("renders submitted platforms sorted by clicks with tracking codes and external URLs", async () => {
        const event = makeEvent({
            event_id: "evt-log-1",
            title: "Bay Area Art Walk",
            platforms: [
                makePlatformData("funcheapsf", "not_started", {
                    tracking_code: 100,
                    click_count: 99,
                }),
                makePlatformData("dothebay", "submitted", {
                    tracking_code: 202,
                    click_count: 12,
                    published_url: "https://dothebay.com/events/art-walk",
                    date_published: "2026-12-21T20:00:00Z",
                }),
                makePlatformData("indybay", "submitted", {
                    tracking_code: 303,
                    click_count: 35,
                    published_url: "https://www.indybay.org/newsitems/art-walk",
                    date_published: "2026-12-22T20:00:00Z",
                }),
            ],
        });
        mockedApi.get.mockResolvedValueOnce({ data: event });
        const handleRefresh = vi.fn().mockResolvedValue(undefined);

        render(<EventCompletionLog event={event} handleRefresh={handleRefresh} />);

        expect(await screen.findByText("IndyBay")).toBeInTheDocument();
        expect(screen.getByText("Do The Bay")).toBeInTheDocument();
        expect(screen.queryByText("Funcheap SF")).not.toBeInTheDocument();

        // Total clicks sums only submitted/skipped/error platforms (35 + 12 = 47)
        expect(screen.getByText("47")).toBeInTheDocument();

        // Rows sorted by click count descending
        const rows = screen.getAllByRole("row");
        expect(rows[1]).toHaveTextContent("IndyBay");
        expect(rows[1]).toHaveTextContent(encode(303));
        expect(rows[2]).toHaveTextContent("Do The Bay");
        expect(rows[2]).toHaveTextContent(encode(202));

        // External published URLs rendered as target=_blank links
        const indyLink = screen.getByRole("link", {
            name: "https://www.indybay.org/newsitems/art-walk",
        });
        expect(indyLink).toHaveAttribute(
            "href",
            "https://www.indybay.org/newsitems/art-walk"
        );
        expect(indyLink).toHaveAttribute("target", "_blank");

        const doTheBayLink = screen.getByRole("link", {
            name: "https://dothebay.com/events/art-walk",
        });
        expect(doTheBayLink).toHaveAttribute(
            "href",
            "https://dothebay.com/events/art-walk"
        );
        expect(doTheBayLink).toHaveAttribute("target", "_blank");

        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: /Refresh Status/i }));
        expect(handleRefresh).toHaveBeenCalledTimes(1);
    });
});

describe("ColorProgressBar", () => {
    it("renders accurate completion percentages and status emojis", () => {
        const { rerender } = render(
            <ColorProgressBar
                platforms={[
                    makePlatformData("funcheapsf", "not_started"),
                    makePlatformData("dothebay", "not_started"),
                ]}
                isFullView={true}
            />
        );
        expect(screen.getByText(/0%/)).toBeInTheDocument();
        expect(screen.getByText(/🔴/)).toBeInTheDocument();

        rerender(
            <ColorProgressBar
                platforms={[
                    makePlatformData("funcheapsf", "submitted"),
                    makePlatformData("dothebay", "in_progress"),
                ]}
                isFullView={true}
            />
        );
        expect(screen.getByText(/50%/)).toBeInTheDocument();
        expect(screen.getByText(/🟠/)).toBeInTheDocument();

        rerender(
            <ColorProgressBar
                platforms={[
                    makePlatformData("funcheapsf", "submitted"),
                    makePlatformData("dothebay", "submitted"),
                ]}
                isFullView={true}
            />
        );
        expect(screen.getByText(/100%/)).toBeInTheDocument();
        expect(screen.getByText(/✅/)).toBeInTheDocument();
    });
});
