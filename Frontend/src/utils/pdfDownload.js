import { resolveImageUrl } from "./imageUrl";

/**
 * Check whether digital PDF downloads are unlocked for an order.
 */
export function isOrderPdfUnlocked(order, settings) {
  if (!order) return false;
  return Boolean(
    order.isPaid ||
      order.status === "delivered" ||
      (settings?.instantPdfOnNumberSubmit &&
        Boolean(order.manualPayment?.senderNumber) &&
        order.manualPayment?.verificationStatus !== "rejected")
  );
}

/**
 * Convert external share links (e.g. Google Drive, Dropbox) into direct-download URLs
 * and resolve relative backend `/uploads/...` paths.
 */
export function getPdfDirectDownloadUrl(rawUrl) {
  const resolved = resolveImageUrl(rawUrl);
  if (!resolved) return "";

  // Google Drive: /file/d/<ID>/view or ?id=<ID>
  const gdriveFileMatch = resolved.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (gdriveFileMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${gdriveFileMatch[1]}`;
  }
  const gdriveOpenMatch = resolved.match(/drive\.google\.com\/open\?id=([^&#]+)/i);
  if (gdriveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${gdriveOpenMatch[1]}`;
  }

  // Dropbox: ?dl=0 -> ?dl=1
  if (/dropbox\.com/i.test(resolved)) {
    if (resolved.includes("dl=0")) return resolved.replace("dl=0", "dl=1");
    if (!resolved.includes("dl=1")) {
      return resolved + (resolved.includes("?") ? "&dl=1" : "?dl=1");
    }
  }

  return resolved;
}

/**
 * Return the viewable URL for opening/previewing the PDF link in a new tab.
 */
export function getPdfViewUrl(rawUrl) {
  return resolveImageUrl(rawUrl);
}

/**
 * Trigger a real file download when CORS permits, or fall back to opening the direct download URL.
 */
export async function triggerPdfDownload(rawUrl, fileName = "document.pdf") {
  const directUrl = getPdfDirectDownloadUrl(rawUrl);
  if (!directUrl) return false;

  const cleanName = fileName && fileName.trim() ? fileName.trim() : "document.pdf";

  try {
    const response = await fetch(directUrl, { mode: "cors" });
    if (!response.ok) throw new Error("Fetch failed");
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = cleanName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2000);
    return true;
  } catch {
    // External hosts without CORS headers (e.g. Google Drive) still download/open cleanly via new tab
    window.open(directUrl, "_blank", "noopener,noreferrer");
    return true;
  }
}

/**
 * Download multiple unlocked PDFs sequentially with a short delay so browsers do not block popups.
 */
export async function downloadAllPdfs(items = []) {
  const valid = (items || []).filter((i) => i?.digitalFileUrl);
  for (let i = 0; i < valid.length; i++) {
    const item = valid[i];
    await triggerPdfDownload(
      item.digitalFileUrl,
      item.digitalFileName || `${item.name || "document"}.pdf`
    );
    if (i < valid.length - 1) {
      await new Promise((r) => setTimeout(r, 450));
    }
  }
  return valid.length;
}
