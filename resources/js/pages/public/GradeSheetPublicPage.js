import React, { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = "/api";

function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export default function GradeSheetPublicPage({ match }) {
    const token = match?.params?.token;
    const [state, setState] = useState({ loading: true, error: null, data: null });

    useEffect(() => {
        if (!token) return;
        axios.get(`${API_BASE}/grade-sheet/public/${token}`)
            .then(({ data }) => setState({ loading: false, error: null, data }))
            .catch((err) => {
                const msg = err.response?.data?.message || "Failed to load grade sheet.";
                setState({ loading: false, error: msg, data: null });
            });
    }, [token]);

    if (state.loading) return (
        <div style={styles.centered}>
            <div style={styles.spinner} />
            <p style={{ color: "#64748b", marginTop: 16 }}>Loading grade sheet…</p>
        </div>
    );

    if (state.error) return (
        <div style={styles.centered}>
            <div style={styles.errorBox}>
                <div style={styles.errorIcon}>⚠</div>
                <h2 style={{ color: "#dc2626", margin: "12px 0 8px" }}>Link Unavailable</h2>
                <p style={{ color: "#64748b", margin: 0 }}>{state.error}</p>
            </div>
        </div>
    );

    const { classroom, grades, expires_at } = state.data;
    const subject   = classroom?.subject;
    const faculty   = classroom?.faculty;
    const sy        = classroom?.sy;
    const syStr     = sy ? `${sy.year}-${sy.year2}` : "";
    const quarterMap = { first: "1st Quarter", second: "2nd Quarter", third: "3rd Quarter" };
    const quarter    = quarterMap[classroom?.quarter] || classroom?.quarter || "";
    const instrName = faculty
        ? [faculty.fname, faculty.mname ? faculty.mname[0]+"." : null, faculty.lname].filter(Boolean).join(" ")
        : "";

    return (
        <div style={styles.page}>
            <div style={styles.card}>
                {/* Header */}
                <div style={styles.header}>
                    <div style={styles.headerLeft}>
                        <div style={styles.badge}>CLASS RECORD</div>
                        <h1 style={styles.title}>{subject?.subject_name || classroom?.class_name}</h1>
                        <p style={styles.subtitle}>{subject?.subject_code} · {classroom?.section?.name || ""} · {syStr}</p>
                    </div>
                    <div style={styles.headerRight}>
                        <InfoRow label="Quarter"    value={quarter} />
                        <InfoRow label="Teacher"    value={instrName} />
                        <InfoRow label="Link expires" value={formatDate(expires_at)} />
                    </div>
                </div>

                {/* Table */}
                <div style={styles.tableWrap}>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={{ ...styles.th, ...styles.thFixed, width: 36 }}>#</th>
                                <th style={{ ...styles.th, ...styles.thFixed, minWidth: 200, textAlign: "left" }}>Learner's Name</th>
                                <th style={styles.th}>1st Quarter</th>
                                <th style={styles.th}>2nd Quarter</th>
                                <th style={styles.th}>3rd Quarter</th>
                                <th style={styles.th}>Final Grade</th>
                                <th style={styles.th}>Descriptor</th>
                                <th style={styles.th}>Remark</th>
                            </tr>
                        </thead>
                        <tbody>
                            {grades.length === 0 && (
                                <tr><td colSpan={8} style={styles.empty}>No learner records found.</td></tr>
                            )}
                            {grades.map((g, i) => {
                                // DepEd: 75 is the passing mark, higher is better.
                                const gradeVal = g.final_grade;
                                const passed   = typeof gradeVal === "number" && gradeVal >= 75;
                                const failed   = typeof gradeVal === "number" && gradeVal < 75;
                                return (
                                    <tr key={g.student_id} style={i % 2 === 0 ? styles.rowEven : styles.rowOdd}>
                                        <td style={{ ...styles.td, textAlign: "center", color: "#94a3b8" }}>{i + 1}</td>
                                        <td style={{ ...styles.td, fontWeight: 500 }}>{g.student_name}</td>
                                        <td style={styles.tdCenter}>{fmt(g.q1_grade)}</td>
                                        <td style={styles.tdCenter}>{fmt(g.q2_grade)}</td>
                                        <td style={styles.tdCenter}>{fmt(g.q3_grade)}</td>
                                        <td style={{ ...styles.tdCenter, ...gradeCell(g.final_grade, passed, failed) }}>
                                            {fmt(g.final_grade)}
                                        </td>
                                        <td style={{ ...styles.tdCenter, fontSize: 12 }}>
                                            {g.descriptor || "—"}
                                        </td>
                                        <td style={{ ...styles.tdCenter, fontWeight: 700,
                                            color: passed ? "#15803d" : failed ? "#dc2626" : "#94a3b8",
                                            background: passed ? "#dcfce7" : failed ? "#fee2e2" : "transparent",
                                        }}>
                                            {g.remark ?? "—"}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <p style={styles.footer}>
                    This is a read-only shared grade sheet. · Expires {formatDate(expires_at)}
                </p>
            </div>
        </div>
    );
}

function InfoRow({ label, value }) {
    return (
        <div style={{ display: "flex", gap: 8, marginBottom: 4, fontSize: 13 }}>
            <span style={{ color: "#94a3b8", minWidth: 90, flexShrink: 0 }}>{label}:</span>
            <span style={{ color: "#1e293b", fontWeight: 500 }}>{value || "—"}</span>
        </div>
    );
}

const fmt = (v) => typeof v === "number" ? Math.round(v) : "—";

function gradeCell(v, passed, failed) {
    if (typeof v !== "number") return {};
    return {
        background: passed ? "#dcfce7" : failed ? "#fee2e2" : "transparent",
        color:      passed ? "#166534" : failed ? "#991b1b" : "inherit",
    };
}

const styles = {
    page: {
        minHeight: "100vh",
        background: "#f1f5f9",
        display: "flex",
        justifyContent: "center",
        padding: "32px 16px",
        fontFamily: "'Inter', system-ui, sans-serif",
    },
    card: {
        background: "#ffffff",
        borderRadius: 16,
        boxShadow: "0 4px 24px rgba(15,23,42,0.08)",
        width: "100%",
        maxWidth: 1200,
        alignSelf: "flex-start",
        overflow: "visible",
    },
    header: {
        background: "#1e3a5f",
        padding: "24px 28px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 24,
        flexWrap: "wrap",
        borderRadius: "16px 16px 0 0",
        overflow: "hidden",
    },
    headerLeft: { flex: 1 },
    headerRight: { flexShrink: 0 },
    badge: {
        display: "inline-block",
        background: "rgba(255,255,255,0.15)",
        color: "#93c5fd",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 1,
        padding: "3px 10px",
        borderRadius: 20,
        marginBottom: 8,
    },
    title: { color: "#ffffff", margin: "0 0 4px", fontSize: 22, fontWeight: 700 },
    subtitle: { color: "#93c5fd", margin: 0, fontSize: 14 },
    tableWrap: { overflowX: "auto", padding: "0 0 8px", borderRadius: "0 0 16px 16px" },
    table: { width: "100%", minWidth: 560, borderCollapse: "collapse", fontSize: 14 },
    th: {
        padding: "10px 14px",
        textAlign: "center",
        fontWeight: 600,
        fontSize: 12,
        color: "#475569",
        background: "#f8fafc",
        borderBottom: "2px solid #e2e8f0",
        whiteSpace: "nowrap",
    },
    thFixed: { position: "sticky", left: 0, zIndex: 1, background: "#f8fafc" },
    td: { padding: "9px 14px", borderBottom: "1px solid #f1f5f9", color: "#1e293b" },
    tdCenter: { padding: "9px 14px", borderBottom: "1px solid #f1f5f9", textAlign: "center" },
    rowEven: { background: "#ffffff" },
    rowOdd:  { background: "#fafafa" },
    empty: { textAlign: "center", padding: 32, color: "#94a3b8" },
    footer: { textAlign: "center", color: "#94a3b8", fontSize: 12, padding: "12px 0 16px", margin: 0 },
    centered: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#f1f5f9" },
    errorBox: { background: "#fff", borderRadius: 16, padding: 40, textAlign: "center", boxShadow: "0 4px 24px rgba(15,23,42,0.08)", maxWidth: 420 },
    errorIcon: { fontSize: 48 },
    spinner: { width: 40, height: 40, border: "4px solid #e2e8f0", borderTopColor: "#2563eb", borderRadius: "50%", animation: "spin 0.8s linear infinite" },
};
