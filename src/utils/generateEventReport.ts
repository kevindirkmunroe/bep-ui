import ExcelJS from "exceljs";
import type { EventDetail } from "../components/dashboard/events/eventDetailTypes.interface";
import { PRINTABLE_PLATFORM, Platform } from "../components/dashboard/events/platforms/platformTypes.interface";

const BRAND_COLOR = "FFD05C25";
const LIGHT_GRAY = "FFF2F2F2";
const WHITE = "FFFFFFFF";

async function embedEventImage(
    workbook: ExcelJS.Workbook,
    worksheet: ExcelJS.Worksheet,
    imageUrl?: string
): Promise<void> {
    
    if (!imageUrl) {
        console.warn("[EventReport] No image URL provided");
        return;
    }

    let objectUrl: string | undefined;

    try {
        const response = await fetch(imageUrl, {
            cache: "no-store",
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
            throw new Error(
                `Image request failed: ${response.status}`
            );
        }

        const blob = await response.blob();

        objectUrl = URL.createObjectURL(blob);

        const image = new Image();
        image.src = objectUrl;

        await image.decode();

        // Maximum dimensions within the report
        const maxWidth = 320;
        const maxHeight = 360;

        // Preserve aspect ratio without upscaling
        const scale = Math.min(
            maxWidth / image.naturalWidth,
            maxHeight / image.naturalHeight,
            1
        );

        const width = Math.max(
            1, Math.round(image.naturalWidth * scale)
        );

        const height = Math.max(
            1, Math.round(image.naturalHeight * scale)
        );

        const canvas = document.createElement("canvas");

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            throw new Error("Unable to create canvas context");
        }

        // White background for transparent images
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);

        ctx.drawImage(image, 0, 0, width, height);

        const base64 = canvas.toDataURL(
            "image/jpeg",
            0.9
        );

        const imageId = workbook.addImage({
            base64,
            extension: "jpeg"
        });

        worksheet.addImage(imageId, {
            tl: { col: 3, row: 2 },
            ext: { width, height },
            editAs: "oneCell"
        });

    } catch (error) {

        console.warn(
            "[EventReport] Unable to embed event image:",
            error
        );

    } finally {

        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
        }
    }
}

export async function generateEventReport(
    event: EventDetail
): Promise<void> {

    const workbook = new ExcelJS.Workbook();

    workbook.creator = "Airhorn.events";
    workbook.created = new Date();
    workbook.title = `${event.title} - Event Performance Report`;

    const platforms = [...event.platforms]
        .filter(p =>
            p.status === "submitted" ||
            p.status === "published" ||
            p.status === "skipped" ||
            p.status === "error"
        )
        .sort((a, b) =>
            (b.click_count ?? 0) - (a.click_count ?? 0)
        );

    const totalClicks = platforms.reduce(
        (sum, p) => sum + (p.click_count ?? 0),
        0
    );

    const trackedPlatforms = platforms.filter(
        p => p.click_count != null
    );

    const averageClicks = trackedPlatforms.length
        ? totalClicks / trackedPlatforms.length
        : null;

    const topPlatform = totalClicks > 0
        ? platforms[0]
        : undefined;

    // ==========================================
    // SHEET 1: EVENT SUMMARY
    // ==========================================

    const summary = workbook.addWorksheet("Event Summary");

    const publishedPlatforms = platforms.filter(p =>
        p.status === "submitted" ||
        p.status === "published"
    );

    summary.columns = [
        { width: 40 },  // A: Metric labels
        { width: 48 },  // B: Metric values
        { width: 3 },   // C: Spacer
        { width: 48 }   // D: Event image
    ];

    summary.mergeCells("A1:D1");

    const titleCell = summary.getCell("A1");

    titleCell.value = "Airhorn.events | Event Performance Report";
    titleCell.font = {
        bold: true,
        size: 16,
        color: { argb: WHITE }
    };
    titleCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: BRAND_COLOR }
    };
    titleCell.alignment = {
        vertical: "middle",
        horizontal: "left"
    };

    summary.getRow(1).height = 36;

    summary.addRow([]);

    summary.addRow(["Event", event.title]);
    summary.addRow(["Event Date / Time", event.start_datetime]);
    summary.addRow(["Venue", event.location_name]);
    summary.addRow(["Organization", event.organization ?? ""]);
    summary.addRow(["City", event.city ?? ""]);
    summary.addRow([]);

    summary.addRow(["Total Tracked Clicks", totalClicks]);
    summary.addRow(["Platforms Submitted / Published", publishedPlatforms.length]);
    summary.addRow(["Platforms with Click Data", trackedPlatforms.length]);
    summary.addRow(["Average Clicks per Tracked Platform", averageClicks]);

    summary.addRow([
        "Top Performing Platform",
        topPlatform
            ? PRINTABLE_PLATFORM[topPlatform.platform] ?? topPlatform.platform
            : "N/A"
    ]);

    summary.addRow([
        "Top Platform Clicks",
        topPlatform?.click_count ?? 0
    ]);

    summary.addRow([]);
    summary.addRow(["Report Generated", new Date()]);

    summary.getCell("B12").numFmt = "0.0";
    summary.getCell("B16").numFmt = "mmm d, yyyy h:mm AM/PM";

    // Style metric labels
    summary.eachRow((row, rowNumber) => {

        if (rowNumber <= 2) return;

        row.getCell(1).font = {
            bold: true
        };

        row.height = 24;

        row.alignment = {
            vertical: "middle"
        };

        if (rowNumber % 2 === 1) {
            row.eachCell(cell => {
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: LIGHT_GRAY }
                };
            });
        }
    });

    // Highlight total clicks
    summary.getCell("B9").font = {
        bold: true,
        size: 24,
        color: { argb: BRAND_COLOR }
    };

    summary.getRow(9).height = 38;

    summary.addRow([]);
    summary.mergeCells("A18:D18");

    summary.getCell("A18").value =
        "Tracked clicks represent recorded link interactions, " +
        "not necessarily unique visitors or ticket purchases.";

    summary.getCell("A18").font = {
        italic: true,
        size: 10,
        color: { argb: "FF777777" }
    };

    summary.getCell("A18").alignment = {
        wrapText: true,
        vertical: "middle"
    };

    summary.getRow(18).height = 32;

    // ==========================================
    // SHEET 2: PLATFORM PERFORMANCE
    // ==========================================

    const performance = workbook.addWorksheet(
        "Platform Performance"
    );

    performance.columns = [
        { header: "Delivery Platform", key: "platform", width: 26 },
        { header: "Date Published", key: "date", width: 26 },
        { header: "Delivery Status", key: "status", width: 20 },
        { header: "Clicks", key: "clicks", width: 12 },
        { header: "% of Total Clicks", key: "percentage", width: 22 },
        { header: "Event Listing URL", key: "url", width: 65 }
    ];

    platforms.forEach(platform => {

        const clicks = platform.click_count ?? null;

        const row = performance.addRow({
            platform: PRINTABLE_PLATFORM[platform.platform] ?? platform.platform,
            date: platform.date_published ?? "",
            status: platform.status,
            clicks,
            percentage:
                clicks !== null && totalClicks > 0
                    ? clicks / totalClicks
                    : null,
            url: platform.published_url ?? ""
        });

        row.getCell("percentage").numFmt = "0.0%";

        if (platform.published_url) {

            const cell = row.getCell("url");

            cell.value = {
                text: platform.published_url,
                hyperlink: platform.published_url
            };

            cell.font = {
                color: { argb: "FF0563C1" },
                underline: true
            };
        }

        row.height = 24;

        row.alignment = {
            vertical: "middle"
        };

        if (row.number % 2 === 0) {
            row.eachCell(cell => {
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: LIGHT_GRAY }
                };
            });
        }
    });

    // Style header row
    const header = performance.getRow(1);

    header.height = 30;

    header.eachCell(cell => {

        cell.font = {
            bold: true,
            color: { argb: WHITE }
        };

        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: BRAND_COLOR }
        };

        cell.alignment = {
            vertical: "middle"
        };
    });

    // Freeze header
    performance.views = [
        {
            state: "frozen",
            ySplit: 1
        }
    ];

    // Enable sorting and filtering
    performance.autoFilter = {
        from: "A1",
        to: `F${platforms.length + 1}`
    };

    await embedEventImage(
        workbook,
        summary,
        event.image
    );

    // ==========================================
    // DOWNLOAD
    // ==========================================

    const buffer = await workbook.xlsx.writeBuffer();

    const blob = new Blob(
        [new Uint8Array(buffer)],
        {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        }
    );

    const filename = event.title
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `${filename || "Event"}_Performance_Report.xlsx`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
