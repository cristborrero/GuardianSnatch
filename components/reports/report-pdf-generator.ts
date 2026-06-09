/**
 * Professional PDF Generator for Theft Reports.
 *
 * Uses jsPDF + html2canvas to create a clean, print-ready
 * document suitable for submitting to authorities or insurance.
 *
 * The PDF includes:
 * - GuardianSnatch branding
 * - Report ID and submission date
 * - Incident category and status
 * - Obfuscated location (GDPR compliant)
 * - Full description
 * - Image (if available)
 * - Metadata footer
 */

import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { ReportRow } from "@/types/supabase";

const BRAND_COLOR = "#4f46e5"; // indigo-600
const MUTED_COLOR = "#6b7280";

/**
 * Format a date for PDF display.
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Try to parse PostGIS location to readable coords.
 * Returns [lat, lng] or null.
 */
function parseLocation(
  loc: unknown,
): [number, number] | null {
  if (!loc) return null;

  try {
    if (typeof loc === "string") {
      const match = loc.match(/POINT\(([\d.-]+)\s+([\d.-]+)\)/i);
      if (match) {
        return [parseFloat(match[2]), parseFloat(match[1])];
      }
    }
    if (typeof loc === "object" && loc !== null) {
      const obj = loc as Record<string, unknown>;
      if (
        obj.type === "Point" &&
        Array.isArray(obj.coordinates) &&
        obj.coordinates.length >= 2
      ) {
        return [obj.coordinates[1] as number, obj.coordinates[0] as number];
      }
      if (
        "coordinates" in obj &&
        Array.isArray(obj.coordinates) &&
        obj.coordinates.length >= 2
      ) {
        return [obj.coordinates[1] as number, obj.coordinates[0] as number];
      }
    }
  } catch {
    // Silent
  }
  return null;
}

/**
 * Category display label.
 */
function categoryLabel(cat: string): string {
  const labels: Record<string, string> = {
    phone_snatch: "Phone Snatch",
    bike_theft: "Bike Theft",
    ebike_theft: "E-Bike Theft",
    attempted: "Attempted Theft",
    suspicious: "Suspicious Activity",
  };
  return labels[cat] ?? cat.replace(/_/g, " ");
}

/**
 * Generate and download a PDF for a given report.
 */
export async function generateReportPDF(report: ReportRow): Promise<void> {
  // Build a hidden HTML element for rendering
  const container = document.createElement("div");
  container.style.cssText =
    "position:fixed;left:-9999px;top:0;width:800px;background:#fff;padding:40px;font-family:Arial,sans-serif;";
  container.innerHTML = buildPDFHTML(report);
  document.body.appendChild(container);

  try {
    // Wait for images to load
    await Promise.all(
      Array.from(container.querySelectorAll("img")).map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete) resolve(undefined);
            else {
              img.onload = () => resolve(undefined);
              img.onerror = () => resolve(undefined);
            }
          }),
      ),
    );

    // Render to canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Calculate image dimensions to fit the page
    const imgWidth = pageWidth - 20; // 10mm margins
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // If content is longer than one page, we need to handle multi-page
    if (imgHeight <= pageHeight - 20) {
      pdf.addImage(imgData, "JPEG", 10, 10, imgWidth, imgHeight);
    } else {
      // Multi-page: use the HTML-based approach for proper pagination
      // For now, scale to fit one page
      const scale = (pageHeight - 20) / imgHeight;
      pdf.addImage(imgData, "JPEG", 10, 10, imgWidth * scale, imgHeight * scale);
    }

    // Save
    const filename = `guardiansnatch-report-${report.id.slice(0, 8)}.pdf`;
    pdf.save(filename);
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Build the inner HTML for the PDF page.
 */
function buildPDFHTML(report: ReportRow): string {
  const location = parseLocation(report.obfuscated_location);
  const category = categoryLabel(report.category);
  const reportedDate = formatDate(report.reported_at);
  const occurredDate = formatDate(report.occurred_at);
  const coords = location
    ? `${location[0].toFixed(4)}, ${location[1].toFixed(4)}`
    : "Location not available";

  let imageHtml = "";
  if (report.image_urls && report.image_urls.length > 0) {
    imageHtml = `
      <div style="margin-top:20px;">
        <h3 style="font-size:12px;color:${MUTED_COLOR};margin:0 0 8px 0;text-transform:uppercase;letter-spacing:0.5px;">Attached Image</h3>
        <img src="${report.image_urls[0]}" alt="Report image" style="max-width:100%;max-height:300px;border-radius:4px;border:1px solid #e5e7eb;" />
      </div>
    `;
  }

  return `
    <div style="margin-bottom:30px;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px;">
        <div style="width:36px;height:36px;background:${BRAND_COLOR};border-radius:8px;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:18px;">G</div>
        <div>
          <h1 style="font-size:20px;font-weight:bold;margin:0;color:#111;">GuardianSnatch</h1>
          <p style="font-size:10px;color:${MUTED_COLOR};margin:2px 0 0 0;">Theft Incident Report</p>
        </div>
      </div>
    </div>

    <div style="border-top:2px solid ${BRAND_COLOR};margin-bottom:20px;"></div>

    <table style="width:100%;border-collapse:collapse;font-size:11px;">
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};width:120px;">Report ID</td>
        <td style="padding:4px 8px;font-weight:500;">#${report.id.slice(0, 8).toUpperCase()}</td>
      </tr>
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Submitted</td>
        <td style="padding:4px 8px;font-weight:500;">${reportedDate}</td>
      </tr>
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Occurred</td>
        <td style="padding:4px 8px;font-weight:500;">${occurredDate}</td>
      </tr>
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Category</td>
        <td style="padding:4px 8px;"><span style="display:inline-block;padding:2px 10px;background:${BRAND_COLOR}15;color:${BRAND_COLOR};border-radius:12px;font-size:10px;font-weight:600;">${category}</span></td>
      </tr>
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Status</td>
        <td style="padding:4px 8px;font-weight:500;text-transform:capitalize;">${report.status}</td>
      </tr>
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Location</td>
        <td style="padding:4px 8px;font-weight:500;">${coords}</td>
      </tr>
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Accuracy</td>
        <td style="padding:4px 8px;font-weight:500;">±100m (obfuscated for privacy)</td>
      </tr>
      ${report.device_type ? `
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Device / Vehicle</td>
        <td style="padding:4px 8px;font-weight:500;">${report.device_type}</td>
      </tr>
      ` : ""}
      ${report.police_report_id ? `
      <tr>
        <td style="padding:4px 8px;color:${MUTED_COLOR};">Police Ref</td>
        <td style="padding:4px 8px;font-weight:500;">${report.police_report_id}</td>
      </tr>
      ` : ""}
    </table>

    <div style="margin-top:20px;">
      <h3 style="font-size:12px;color:${MUTED_COLOR};margin:0 0 8px 0;text-transform:uppercase;letter-spacing:0.5px;">Description</h3>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;padding:12px;font-size:11px;line-height:1.6;color:#374151;">
        ${report.description.replace(/\n/g, "<br>")}
      </div>
    </div>

    ${imageHtml}

    <div style="margin-top:30px;border-top:1px solid #e5e7eb;padding-top:12px;font-size:9px;color:${MUTED_COLOR};text-align:center;">
      <p style="margin:0 0 4px 0;">Generated by GuardianSnatch — community-powered theft prevention</p>
      <p style="margin:0;">Report #${report.id.slice(0, 8).toUpperCase()} · ${new Date().toLocaleDateString("en-GB")}</p>
    </div>
  `;
}
