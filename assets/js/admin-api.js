
import { API_BASE_URL } from "./utils/constants.js";

function buildUrl(path, params) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${API_BASE_URL}${normalizedPath}`);

    if (params && typeof params === "object") {
        Object.entries(params).forEach(([key, value]) => {
            if (
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
            ) {
                url.searchParams.set(key, String(value));
            }
        });
    }

    return url.toString();
}

async function parseResponse(response) {
    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
        const text = await response.text();

        if (!response.ok) {
            throw new Error(text || `Request failed (${response.status}).`);
        }

        throw new Error("The server returned an unexpected response.");
    }

    const result = await response.json();

    if (!response.ok || result.success === false) {
        const error = new Error(
            result.error?.message ||
            result.message ||
            `Request failed (${response.status}).`
        );

        error.status = response.status;
        error.code = result.error?.code || "REQUEST_FAILED";
        error.details = result.error?.details || [];
        error.requestId = result.requestId || null;

        throw error;
    }

    return result;
}

async function performRequest(path, options, retrying = false) {
    const auth = window.AdminAuth;

    let token = null;

    if (options.auth !== false && auth) {
        token = await auth.ensureAccessToken();
    }

    const headers = new Headers(options.headers || {});

    if (options.auth !== false && token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    let body = options.body;

    if (
        body !== undefined &&
        body !== null &&
        !(body instanceof FormData) &&
        typeof body !== "string"
    ) {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify(body);
    }

    const response = await fetch(buildUrl(path, options.params), {
        method: options.method || "GET",
        headers,
        body,
        credentials: "include",
        signal: options.signal
    });

    if (
        response.status === 401 &&
        options.auth !== false &&
        !retrying &&
        auth
    ) {
        try {
            await auth.refreshAccessToken();
            return performRequest(path, options, true);
        } catch {
            auth.clearSession();
            window.location.replace("login.html");
            throw new Error("Your session has expired. Please sign in again.");
        }
    }

    return parseResponse(response);
}

export async function request(path, options = {}) {
    if (!path || typeof path !== "string") {
        throw new TypeError("An API endpoint is required.");
    }

    return performRequest(path, {
        method: options.method || "GET",
        body: options.body,
        params: options.params,
        headers: options.headers,
        signal: options.signal,
        auth: options.auth !== false
    });
}

export async function upload(path, formData, options = {}) {
    if (!(formData instanceof FormData)) {
        throw new TypeError("Upload data must be a FormData instance.");
    }

    return request(path, {
        ...options,
        method: options.method || "POST",
        body: formData
    });
}

export function get(path, params, options = {}) {
    return request(path, { ...options, method: "GET", params });
}

export function post(path, body, options = {}) {
    return request(path, { ...options, method: "POST", body });
}

export function patch(path, body, options = {}) {
    return request(path, { ...options, method: "PATCH", body });
}

export function put(path, body, options = {}) {
    return request(path, { ...options, method: "PUT", body });
}

export function remove(path, options = {}) {
    return request(path, { ...options, method: "DELETE" });
}

const AdminAPI = {
    request,
    upload,
    get,
    post,
    patch,
    put,
    delete: remove
};

window.AdminAPI = AdminAPI;

export default AdminAPI;
