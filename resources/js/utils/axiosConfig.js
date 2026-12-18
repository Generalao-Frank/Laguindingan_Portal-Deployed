import axios from "axios";
import { Modal } from "antd";
import secureLocalStorage from "react-secure-storage";
import { useLoadingStore } from "~/states/loadingState";
import { BASE_URL } from "./constant";

// Statuses handled by the calling code (no global modal / redirect)
const SILENT_STATUSES = [304, 404];

// Prevent stacking multiple error modals on bursts of failed requests
let isErrorModalOpen = false;
const showErrorModal = (statusCode, content) => {
    if (isErrorModalOpen) return;
    isErrorModalOpen = true;
    Modal.error({
        title: statusCode ? `Error ${statusCode}` : "Something went wrong",
        content,
        centered: true,
        okText: "Close",
        afterClose: () => {
            isErrorModalOpen = false;
        },
    });
};

const instance = axios.create({
    baseURL: BASE_URL + "api/",
});

const buildErrorMessage = (data) => {
    if (!data) {
        return "Something went wrong. Please try again.";
    }

    if (typeof data.message === "string" && data.message.trim()) {
        return data.message;
    }

    if (Array.isArray(data.message)) {
        return data.message.filter(Boolean).join(" ");
    }

    if (data.errors && typeof data.errors === "object") {
        const validationMessage = Object.values(data.errors)
            .flat()
            .filter(Boolean)
            .join(" ");

        if (validationMessage) {
            return validationMessage;
        }
    }

    if (typeof data.error === "string" && data.error.trim()) {
        return data.error;
    }

    return "Something went wrong. Please try again.";
};

// Add request interceptor — attaches a *fresh* token on every request
instance.interceptors.request.use(
    (config) => {
        const loadingStore = useLoadingStore.getState();
        const token = secureLocalStorage.getItem("access_token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        } else {
            delete config.headers.Authorization;
        }
        return config;
    },
    (error) => {
        const loadingStore = useLoadingStore.getState();
        loadingStore.hideLoading();
        return Promise.reject(error);
    }
);

// Add response interceptor for success/error handling
instance.interceptors.response.use(
    (response) => {
        const loadingStore = useLoadingStore.getState();
        loadingStore.hideLoading();
        return response;
    },
    (error) => {
        const loadingStore = useLoadingStore.getState();
        loadingStore.hideLoading();

        const statusCode = error.response ? error.response.status : null;

        // No / invalid token → session expired, send the user to login
        if (statusCode === 401) {
            secureLocalStorage.removeItem("access_token");
            const pathname = window.location.pathname;
            if (pathname !== "/login") {
                window.location.href = `/login?type=session-expired&link=${encodeURIComponent(
                    window.location.href,
                )}`;
            }
            return Promise.reject(error);
        }

        // Let the calling code handle these (e.g. not-found / not-modified)
        if (SILENT_STATUSES.includes(statusCode)) {
            return Promise.reject(error);
        }

        // Everything else → surface a dismissible error modal (no page redirect)
        showErrorModal(statusCode, buildErrorMessage(error?.response?.data));

        return Promise.reject(error);
    }
);

// Set auth token
const updateAuthToken = () => {
    const access_token = secureLocalStorage.getItem("access_token");
    instance.defaults.headers.common["Authorization"] = `Bearer ${access_token}`;
};

// Initialize auth token
updateAuthToken();

// Optional: Add a method to refresh token when needed
export const refreshAuthToken = (newToken) => {
    secureLocalStorage.setItem("access_token", newToken);
    updateAuthToken();
};

export default instance;
