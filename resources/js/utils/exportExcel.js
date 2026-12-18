import * as XLSX from "xlsx-js-style";
import { saveAs } from "file-saver";

/* ── Shared style tokens ───────────────────────────────────────────────── */
const BRAND = "FF2563EB";       // header fill
const BRAND_DARK = "FF1E3A8A";  // title text
const MUTED = "FF64748B";       // subtitle text
const GRID = "FFD9D9D9";        // cell borders
const ZEBRA = "FFF1F5F9";       // alternate row fill

const THIN = { style: "thin", color: { rgb: GRID } };
const ALL_BORDERS = { top: THIN, bottom: THIN, left: THIN, right: THIN };

const titleStyle = {
    font: { bold: true, sz: 15, color: { rgb: BRAND_DARK } },
    alignment: { horizontal: "left", vertical: "center" },
};
const subtitleStyle = {
    font: { sz: 10, italic: true, color: { rgb: MUTED } },
    alignment: { horizontal: "left", vertical: "center" },
};
const headerStyle = {
    font: { bold: true, sz: 11, color: { rgb: "FFFFFFFF" } },
    fill: { fgColor: { rgb: BRAND } },
    alignment: { horizontal: "center", vertical: "center", wrapText: true },
    border: ALL_BORDERS,
};
const dataStyle = (zebra) => ({
    font: { sz: 10, color: { rgb: "FF1F2937" } },
    alignment: { vertical: "center" },
    border: ALL_BORDERS,
    ...(zebra ? { fill: { fgColor: { rgb: ZEBRA } } } : {}),
});

/* ── Helpers ───────────────────────────────────────────────────────────── */
const autoCols = (headers, rows) =>
    headers.map((h) => {
        const widest = rows.reduce((max, r) => {
            const v = r[h] == null ? "" : String(r[h]);
            return Math.max(max, v.length);
        }, String(h).length);
        return { wch: Math.min(Math.max(widest + 2, 9), 48) };
    });

const safeName = (name) =>
    String(name || "Sheet").replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet";

const stamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const setStyle = (ws, r, c, s) => {
    const ref = XLSX.utils.encode_cell({ r, c });
    if (!ws[ref]) ws[ref] = { t: "s", v: "" };
    ws[ref].s = { ...(ws[ref].s || {}), ...s };
};

/**
 * Build a styled worksheet: optional title + subtitle banner, a bold brand
 * header row, zebra-striped bordered data, auto column widths, frozen header.
 */
const buildSheet = ({ rows = [], title, subtitle }) => {
    const headers = rows.length ? Object.keys(rows[0]) : ["No data"];
    const lastCol = Math.max(headers.length - 1, 0);

    const aoa = [];
    const merges = [];
    let r = 0;

    if (title) {
        aoa.push([title]);
        merges.push({ s: { r, c: 0 }, e: { r, c: lastCol } });
        r++;
    }
    if (subtitle) {
        aoa.push([subtitle]);
        merges.push({ s: { r, c: 0 }, e: { r, c: lastCol } });
        r++;
    }
    if (title || subtitle) {
        aoa.push([]); // spacer
        r++;
    }

    const headerRow = r;
    aoa.push(headers);
    rows.forEach((row) => aoa.push(headers.map((h) => (row[h] == null ? "" : row[h]))));

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = autoCols(headers, rows);
    if (merges.length) ws["!merges"] = merges;

    // Apply styles
    if (title) setStyle(ws, 0, 0, titleStyle);
    if (subtitle) setStyle(ws, title ? 1 : 0, 0, subtitleStyle);
    headers.forEach((_, c) => setStyle(ws, headerRow, c, headerStyle));
    rows.forEach((_, i) => {
        const rowIdx = headerRow + 1 + i;
        headers.forEach((__, c) => setStyle(ws, rowIdx, c, dataStyle(i % 2 === 1)));
    });

    // Row heights: title / header a touch taller.
    ws["!rows"] = aoa.map((_, idx) =>
        idx === 0 && title ? { hpt: 22 } : idx === headerRow ? { hpt: 20 } : { hpt: 16 },
    );

    return ws;
};

const write = (wb, filename) => {
    const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(
        new Blob([out], { type: "application/octet-stream" }),
        filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`,
    );
};

/**
 * Export a single dataset to a styled one-sheet .xlsx file.
 * @param {string} filename
 * @param {string} sheetName
 * @param {object[]} rows
 * @param {{title?: string, subtitle?: string}} [opts]
 */
export const exportSheet = (filename, sheetName, rows = [], opts = {}) => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
        wb,
        buildSheet({ rows, title: opts.title || sheetName, subtitle: opts.subtitle }),
        safeName(sheetName),
    );
    write(wb, `${filename}_${stamp()}`);
};

/**
 * Export a styled multi-sheet workbook.
 * @param {string} filename
 * @param {{name: string, rows: object[], title?: string, subtitle?: string}[]} sheets
 */
export const exportWorkbook = (filename, sheets = []) => {
    const wb = XLSX.utils.book_new();
    const used = sheets.filter((s) => Array.isArray(s.rows));
    if (!used.length) return;
    used.forEach((s) =>
        XLSX.utils.book_append_sheet(
            wb,
            buildSheet({ rows: s.rows, title: s.title || s.name, subtitle: s.subtitle }),
            safeName(s.name),
        ),
    );
    write(wb, `${filename}_${stamp()}`);
};

export default exportWorkbook;
