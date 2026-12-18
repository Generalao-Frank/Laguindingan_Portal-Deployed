import secureLocalStorage from "react-secure-storage";
import dayjs from "dayjs";

const setCookie = (data) => {
    var d = new Date();
    d.setDate(d.getDate() + 1);
    var expires = "expires=" + d.toUTCString();
    document.cookie = data[0] + "=" + data[1] + ";" + expires + ";path=/";
};

const getCookie = (cname) => {
    var name = cname + "=";
    var ca = document.cookie.split(";");
    for (var i = 0; i < ca.length; i++) {
        var c = ca[i];
        while (c.charAt(0) == " ") {
            c = c.substring(1);
        }
        if (c.indexOf(name) == 0) {
            return c.substring(name.length, c.length);
        }
    }
    return "";
};

const seurityRoutes = (params) => {
    function isBase64(str) {
        if (str === "" || str.trim() === "") {
            return false;
        }
        try {
            return btoa(atob(str)) == str;
        } catch (err) {
            return false;
        }
    }
    if (!isBase64(params?.key) || params?.id !== atob(params?.key))
        window.location.href = "/404";
};

const baseURL = (paams) => {
    return window.location.origin;
};

const getStorage = (value) => {
    return secureLocalStorage.getItem([value]);
};

const delay = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

const formatDate = (date, time = false) => {
    const parsedDate = dayjs(date);
    if (!parsedDate.isValid()) {
        return "Invalid Date"; // or return "";
    }

    const formatString = time ? "MMMM DD, YYYY h:mm A" : "MMMM DD, YYYY";
    return parsedDate.format(formatString);
};

const formatDueDate = (date) => {
    const d = dayjs(date).startOf("day");
    const now = dayjs().startOf("day");
    const diff = d.diff(now, "day");

    if (diff === 0) {
        return "Due today";
    } else if (diff === 1) {
        return "Due tomorrow";
    } else if (diff > 1 && diff <= 7) {
        return `Due in ${diff} days`;
    } else if (diff > 7) {
        return `Due ${d.format("MMM D")}`;
    } else if (diff === -1) {
        return "Overdue by 1 day";
    } else if (diff < -1) {
        return `Overdue by ${Math.abs(diff)} days`;
    } else {
        return `Due ${d.format("MMM D")}`;
    }
};

const formatFacebookDate = (date) => {
    const d = dayjs(date);
    const now = dayjs();
    const yesterday = now.subtract(1, "day");
    const diffInSeconds = now.diff(d, "second");
    const diffInMinutes = now.diff(d, "minute");
    const diffInHours = now.diff(d, "hour");

    if (diffInSeconds < 60) {
        return "Just now";
    } else if (diffInMinutes < 60) {
        return `${diffInMinutes} min${diffInMinutes > 1 ? "s" : ""} ago`;
    } else if (d.isSame(now, "day")) {
        return `${diffInHours} hr${diffInHours > 1 ? "s" : ""} ago`;
    } else if (d.isSame(yesterday, "day")) {
        return `Yesterday at ${d.format("h:mm A")}`;
    } else if (d.isSame(now, "year")) {
        return d.format("MMM D [at] h:mm A");
    } else {
        return d.format("MMM D, YYYY [at] h:mm A");
    }
};

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

/**
 * Returns true if the student is currently online.
/**
 * Works with any of these shapes:
 *   student object  → has user_id
 *   student object  → has nested user { id }
 *   user object     → has id directly  (pass student?.user)
 */
const isStudentOnline = (student) => {
    if (typeof student?.is_online === "boolean") return student.is_online;
    const seen = student?.last_seen_at || student?.last_active_at;
    if (!seen) return false;
    const t = new Date(seen).getTime();
    return !Number.isNaN(t) && Date.now() - t < ONLINE_WINDOW_MS;
};

/**
 * Returns a human-readable "last seen" string (e.g. "3m ago") or null
 * if no last_seen_at / last_active_at is available.
 */
const formatLastSeen = (student) => {
    const seen = student?.last_seen_at || student?.last_active_at;
    if (!seen) return null;
    const t = new Date(seen).getTime();
    if (Number.isNaN(t)) return null;
    const diff = Math.max(0, Date.now() - t);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
};

export {
    setCookie,
    getCookie,
    delay,
    seurityRoutes,
    baseURL,
    getStorage,
    formatDate,
    formatDueDate,
    formatFacebookDate,
    isStudentOnline,
    formatLastSeen,
};
