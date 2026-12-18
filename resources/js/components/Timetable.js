import React, { useState, useMemo } from "react";
import { Segmented, Tooltip, Tag, Skeleton } from "antd";
import {
    ArrowRightOutlined,
    BookOutlined,
    CalendarOutlined,
    ClockCircleOutlined,
    EnvironmentOutlined,
    FieldTimeOutlined,
    UnorderedListOutlined,
    UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import "~/assets/scss/Timetable.scss";

/* ─── Constants ─────────────────────────────────────────────── */
const PALETTE = [
    { bg: "#6366f1", light: "rgba(99,102,241,0.11)",  border: "rgba(99,102,241,0.28)" },
    { bg: "#0ea5e9", light: "rgba(14,165,233,0.11)",  border: "rgba(14,165,233,0.28)" },
    { bg: "#10b981", light: "rgba(16,185,129,0.11)",  border: "rgba(16,185,129,0.28)" },
    { bg: "#f59e0b", light: "rgba(245,158,11,0.11)",  border: "rgba(245,158,11,0.28)" },
    { bg: "#ef4444", light: "rgba(239,68,68,0.11)",   border: "rgba(239,68,68,0.28)"  },
    { bg: "#8b5cf6", light: "rgba(139,92,246,0.11)",  border: "rgba(139,92,246,0.28)" },
    { bg: "#ec4899", light: "rgba(236,72,153,0.11)",  border: "rgba(236,72,153,0.28)" },
    { bg: "#14b8a6", light: "rgba(20,184,166,0.11)",  border: "rgba(20,184,166,0.28)" },
];

const DAYS   = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const D_SHORT = { Monday:"Mon", Tuesday:"Tue", Wednesday:"Wed", Thursday:"Thu", Friday:"Fri", Saturday:"Sat" };
const GRID_START = 7;   // 7 AM
const GRID_END   = 21;  // 9 PM
const HOUR_H     = 60;  // px per hour in week grid
const TOTAL_H    = (GRID_END - GRID_START) * HOUR_H; // total grid px height

const toMins  = (t = "00:00") => { const [h,m] = t.split(":").map(Number); return h*60+m; };
const fmtTime = (t) => {
    if (!t) return "";
    const [h,m] = t.split(":").map(Number);
    return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`;
};

/* ─── Helpers ───────────────────────────────────────────────── */
const useColorMap = (schedules) =>
    useMemo(() => {
        const map = {}; let idx = 0;
        (schedules||[]).forEach(s => {
            const k = s.subject || s.code || String(s.id);
            if (!map[k]) { map[k] = PALETTE[idx % PALETTE.length]; idx++; }
        });
        return map;
    }, [schedules]);

/* ─── Sub-views ─────────────────────────────────────────────── */
const WeekView = ({ byDay, todayName, getColor, onEventClick }) => {
    const hours = Array.from({ length: GRID_END - GRID_START + 1 }, (_, i) => GRID_START + i);
    const clickable = !!onEventClick;

    return (
        <div className="tt-week">
            {/* Day headers */}
            <div className="tt-week-head">
                <div className="tt-gutter" />
                {DAYS.map(day => (
                    <div key={day} className={`tt-week-day-col-head ${day===todayName?"is-today":""}`}>
                        <span className="tt-day-short">{D_SHORT[day]}</span>
                        <span className="tt-day-full">{day}</span>
                        {day===todayName && <span className="tt-today-pip" />}
                    </div>
                ))}
            </div>

            {/* Scrollable grid */}
            <div className="tt-week-body" style={{ height: TOTAL_H + 32 }}>
                {/* Time gutter */}
                <div className="tt-gutter">
                    {hours.map(h => (
                        <div key={h} className="tt-hour-label" style={{ top: (h - GRID_START) * HOUR_H }}>
                            {fmtTime(`${String(h).padStart(2,"0")}:00`)}
                        </div>
                    ))}
                </div>

                {/* Day columns */}
                {DAYS.map(day => (
                    <div key={day} className={`tt-week-day-col ${day===todayName?"is-today":""}`}>
                        {hours.map(h => (
                            <div key={h} className="tt-grid-line" style={{ top: (h - GRID_START) * HOUR_H }} />
                        ))}

                        {(byDay[day]||[]).map((sched, i) => {
                            const startMins = toMins(sched.start_time) - GRID_START * 60;
                            const endMins   = toMins(sched.end_time)   - GRID_START * 60;
                            const top    = (startMins / 60) * HOUR_H;
                            const height = Math.max(((endMins - startMins) / 60) * HOUR_H - 4, 28);
                            const clr = getColor(sched);
                            return (
                                <Tooltip key={i}
                                    title={
                                        <div className="tt-tip">
                                            <div className="tt-tip-subject">{sched.subject}</div>
                                            {sched.instructor && <div><UserOutlined /> {sched.instructor}</div>}
                                            {sched.room       && <div><EnvironmentOutlined /> {sched.room}</div>}
                                            <div><ClockCircleOutlined /> {fmtTime(sched.start_time)} – {fmtTime(sched.end_time)}</div>
                                            {clickable && <div className="tt-tip-open"><ArrowRightOutlined /> Open classroom</div>}
                                        </div>
                                    }
                                    placement="right" mouseEnterDelay={0.3}
                                >
                                    <div
                                        className={`tt-event${clickable ? " tt-event--clickable" : ""}`}
                                        style={{
                                            top, height,
                                            background: `linear-gradient(160deg, ${clr.bg}f0 0%, ${clr.bg}bb 100%)`,
                                            borderLeft: `3px solid ${clr.bg}`,
                                            boxShadow: `0 2px 8px ${clr.bg}33`,
                                        }}
                                        onClick={clickable ? () => onEventClick(sched) : undefined}
                                    >
                                        <div className="tt-event-name">{sched.subject}</div>
                                        {height > 38 && <div className="tt-event-time">{fmtTime(sched.start_time)}</div>}
                                        {height > 56 && sched.room && <div className="tt-event-room"><EnvironmentOutlined />{sched.room}</div>}
                                        {clickable && height > 48 && (
                                            <div className="tt-event-arrow"><ArrowRightOutlined /></div>
                                        )}
                                    </div>
                                </Tooltip>
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
};

const TodayView = ({ byDay, todayName, getColor, onEventClick }) => {
    const scheds = byDay[todayName] || [];
    const clickable = !!onEventClick;

    if (!scheds.length) return (
        <div className="tt-empty">
            <div className="tt-empty-icon-wrap"><CalendarOutlined /></div>
            <div className="tt-empty-title">No classes today</div>
            <div className="tt-empty-sub">Enjoy your day — nothing scheduled for {todayName}.</div>
        </div>
    );
    return (
        <div className="tt-today">
            <div className="tt-today-label">
                <span className="tt-today-day">{todayName}</span>
                <span className="tt-today-date">{dayjs().format("MMMM D, YYYY")}</span>
            </div>
            <div className="tt-today-list">
                {scheds.map((sched, i) => {
                    const clr = getColor(sched);
                    return (
                        <div key={i} className="tt-today-item">
                            <div className="tt-today-time-col">
                                <span className="tt-today-start">{fmtTime(sched.start_time)}</span>
                                <div className="tt-today-connector" style={{ background: clr.bg }} />
                                <span className="tt-today-end">{fmtTime(sched.end_time)}</span>
                            </div>
                            <div
                                className={`tt-today-card${clickable ? " tt-today-card--clickable" : ""}`}
                                style={{ borderLeft: `4px solid ${clr.bg}`, background: clr.light }}
                                onClick={clickable ? () => onEventClick(sched) : undefined}
                            >
                                <div className="tt-today-card-head">
                                    <span className="tt-today-subject" style={{ color: clr.bg }}>{sched.subject}</span>
                                    {sched.code && (
                                        <span className="tt-today-code" style={{ color: clr.bg, background: clr.light, border: `1px solid ${clr.border}` }}>
                                            {sched.code}
                                        </span>
                                    )}
                                    {clickable && (
                                        <span className="tt-open-arrow" style={{ color: clr.bg }}><ArrowRightOutlined /></span>
                                    )}
                                </div>
                                <div className="tt-today-meta">
                                    {sched.instructor && <span><UserOutlined />{sched.instructor}</span>}
                                    {sched.room       && <span><EnvironmentOutlined />{sched.room}</span>}
                                    <span><ClockCircleOutlined />{fmtTime(sched.start_time)} – {fmtTime(sched.end_time)}</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const ListView = ({ byDay, todayName, getColor, onEventClick }) => {
    const hasAny = DAYS.some(d => (byDay[d]||[]).length > 0);
    const clickable = !!onEventClick;

    if (!hasAny) return (
        <div className="tt-empty">
            <div className="tt-empty-icon-wrap"><UnorderedListOutlined /></div>
            <div className="tt-empty-title">No schedules</div>
            <div className="tt-empty-sub">Add classes to see them listed here.</div>
        </div>
    );
    return (
        <div className="tt-list">
            {DAYS.map(day => {
                const scheds = byDay[day] || [];
                if (!scheds.length) return null;
                const isToday = day === todayName;
                return (
                    <div key={day} className={`tt-list-group ${isToday?"is-today":""}`}>
                        <div className="tt-list-group-head">
                            <span className="tt-list-day">{day}</span>
                            {isToday && <Tag className="tt-today-tag">Today</Tag>}
                            <span className="tt-list-count">{scheds.length} class{scheds.length!==1?"es":""}</span>
                        </div>
                        <div className="tt-list-items">
                            {scheds.map((sched, i) => {
                                const clr = getColor(sched);
                                return (
                                    <div
                                        key={i}
                                        className={`tt-list-item${clickable ? " tt-list-item--clickable" : ""}`}
                                        style={{ borderLeft: `4px solid ${clr.bg}` }}
                                        onClick={clickable ? () => onEventClick(sched) : undefined}
                                    >
                                        <div className="tt-list-item-accent" style={{ background: clr.bg }} />
                                        <div className="tt-list-item-body">
                                            <div className="tt-list-subject">{sched.subject}</div>
                                            <div className="tt-list-meta">
                                                <span><ClockCircleOutlined />{fmtTime(sched.start_time)} – {fmtTime(sched.end_time)}</span>
                                                {sched.instructor && <span><UserOutlined />{sched.instructor}</span>}
                                                {sched.room       && <span><EnvironmentOutlined />{sched.room}</span>}
                                            </div>
                                        </div>
                                        {sched.code && (
                                            <div className="tt-list-code" style={{ color: clr.bg, border: `1px solid ${clr.border}`, background: clr.light }}>
                                                {sched.code}
                                            </div>
                                        )}
                                        {clickable && (
                                            <div className="tt-list-item-arrow" style={{ color: clr.bg }}>
                                                <ArrowRightOutlined />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

/* ─── Main component ────────────────────────────────────────── */
const Timetable = ({
    schedules = [],
    loading = false,
    title = "Timetable",
    showTitle = true,
    className = "",
    onEventClick = null,   // optional: (scheduleItem) => void
}) => {
    const [view, setView] = useState("week");
    const todayName = dayjs().format("dddd");
    const colorMap  = useColorMap(schedules);
    const getColor  = (s) => colorMap[s.subject || s.code || String(s.id)] || PALETTE[0];

    const byDay = useMemo(() => {
        const map = {};
        DAYS.forEach(d => (map[d] = []));
        (schedules||[]).forEach(s => { if (map[s.day]) map[s.day].push(s); });
        Object.keys(map).forEach(d => map[d].sort((a,b) => toMins(a.start_time) - toMins(b.start_time)));
        return map;
    }, [schedules]);

    const viewOptions = [
        { label: <span className="tt-seg-label"><CalendarOutlined />Week</span>,   value: "week" },
        { label: <span className="tt-seg-label"><FieldTimeOutlined />Today</span>, value: "day"  },
        { label: <span className="tt-seg-label"><UnorderedListOutlined />List</span>, value: "list" },
    ];

    return (
        <div className={`timetable ${className}`}>
            {/* Toolbar */}
            <div className="timetable-toolbar">
                {showTitle && (
                    <div className="timetable-toolbar-title">
                        <div className="timetable-toolbar-icon"><BookOutlined /></div>
                        <span>{title}</span>
                    </div>
                )}
                <Segmented
                    className="timetable-seg"
                    value={view}
                    onChange={setView}
                    options={viewOptions}
                />
            </div>

            {/* Body */}
            <div className="timetable-body">
                {loading ? (
                    <div className="tt-skeleton">
                        <Skeleton active paragraph={{ rows: 6 }} />
                    </div>
                ) : (
                    <>
                        {view === "week" && <WeekView  byDay={byDay} todayName={todayName} getColor={getColor} onEventClick={onEventClick} />}
                        {view === "day"  && <TodayView byDay={byDay} todayName={todayName} getColor={getColor} onEventClick={onEventClick} />}
                        {view === "list" && <ListView  byDay={byDay} todayName={todayName} getColor={getColor} onEventClick={onEventClick} />}
                    </>
                )}
            </div>
        </div>
    );
};

export default Timetable;
