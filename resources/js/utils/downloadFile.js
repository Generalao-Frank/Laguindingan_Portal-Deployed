import axiosConfig from "./axiosConfig";

/**
 * Downloads a binary file (e.g. .xlsx export) from an authenticated API
 * endpoint via a blob response and triggers a browser download.
 */
export const downloadFile = async (url, fallbackName, params = {}) => {
    const response = await axiosConfig.get(url, {
        params,
        responseType: "blob",
    });

    // Prefer the server-provided filename when present.
    const disposition = response?.headers?.["content-disposition"] || "";
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    const filename = decodeURIComponent(match?.[1] || fallbackName);

    const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
};

/** Client-side CSV download from an array of row arrays. */
export const downloadCsv = (rows, filename) => {
    const escapeCell = (cell) => {
        const text = cell === null || cell === undefined ? "" : String(cell);
        return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\n");
    const blobUrl = window.URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
};
