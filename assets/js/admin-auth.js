
import {
    API_BASE_URL,
    API_PREFIX,
    ADMIN_ROLES
} from "./utils/constants.js";

let accessToken = null;
let currentUser = null;
let refreshPromise = null;

const AUTH_ENDPOINT = `${API_PREFIX.replace(/\/+$/, "")}/auth`;

function getApiUrl(path) {
    const base = String(API_BASE_URL || "").replace(/\/+$/, "");
    const prefix = String(API_PREFIX || "").replace(/\/+$/, "");

    if (!base) {
        throw new Error("Backend API URL is not configured.");
    }

    const normalizedPath = path.startsWith("/")
        ? path
        : `/${path}`;

    // Prevent duplicate /api/v1 when the base URL already contains it.
    const cleanPath = prefix &&
        base.endsWith(prefix) &&
        normalizedPath.startsWith(`${prefix}/`)
            ? normalizedPath.slice(prefix.length)
            : normalizedPath;

    return `${base}${cleanPath}`;
}

async function parseResponse(response) {
    const text = await response.text();

    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch {
            throw new Error(
                `Backend returned an invalid response (HTTP ${response.status}).`
            );
        }
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.error?.message ||
            result.message ||
            `Backend request failed (HTTP ${response.status}).`
        );
    }

    return result;
}

async function apiRequest(path, options = {}) {
    const url = getApiUrl(path);

    const headers = {
        Accept: "application/json",
        ...(options.headers || {})
    };

    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (options.auth !== false && accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
    }

    const requestOptions = {
        method: options.method || "GET",
        credentials: "include",
        headers,
        ...(options.body !== undefined
            ? { body: JSON.stringify(options.body) }
            : {})
    };

    let response;

    try {
        response = await fetch(url, requestOptions);
    } catch (error) {
        console.error("Backend connection failed:", {
            url,
            method: requestOptions.method,
            error
        });

        throw new Error(
            "Unable to connect to the backend. Check the backend URL, internet connection and browser network permissions."
        );
    }

    return parseResponse(response);
}

async function authRequest(path, options = {}) {
    return apiRequest(path, {
        ...options,
        auth: options.auth ?? false
    });
}

function extractData(response) {
    return response?.data || {};
}

function isAuthorizedRole(role) {
    return ADMIN_ROLES.includes(
        String(role || "").toLowerCase()
    );
}

export function setAccessToken(token) {
    accessToken = typeof token === "string" && token.trim()
        ? token.trim()
        : null;
}

export function getAccessToken() {
    return accessToken;
}

export function getCurrentUser() {
    return currentUser;
}

export function isAuthenticated() {
    return Boolean(accessToken && currentUser);
}

export function hasAdminAccess() {
    return Boolean(
        currentUser &&
        isAuthorizedRole(currentUser.role)
    );
}

/**
 * Refresh the access token using the HttpOnly refresh cookie.
 * Refresh tokens are never stored in localStorage.
 */
export async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        try {
            const response = await authRequest(
                `${AUTH_ENDPOINT}/refresh`,
                {
                    method: "POST"
                }
            );

            const data = extractData(response);

            if (!data.accessToken) {
                throw new Error(
                    "Backend did not return an access token."
                );
            }

            setAccessToken(data.accessToken);

            return data.accessToken;
        } catch (error) {
            setAccessToken(null);
            currentUser = null;

            throw error;
        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

/**
 * Administrator login.
 */
export async function login(email, password) {
    if (!email || !password) {
        throw new Error("Email and password are required.");
    }

    const response = await authRequest(
        `${AUTH_ENDPOINT}/login`,
        {
            method: "POST",
            body: {
                email: email.trim(),
                password
            }
        }
    );

    const data = extractData(response);
    const user = data.user;

    if (!data.accessToken || !user) {
        throw new Error(
            "Backend returned an incomplete login response."
        );
    }

    if (!isAuthorizedRole(user.role)) {
        try {
            await authRequest(
                `${AUTH_ENDPOINT}/logout`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${data.accessToken}`
                    }
                }
            );
        } catch (error) {
            console.warn(
                "Unable to revoke unauthorized session:",
                error
            );
        }

        setAccessToken(null);
        currentUser = null;

        throw new Error(
            "This account does not have administrator access."
        );
    }

    setAccessToken(data.accessToken);
    currentUser = user;

    return user;
}

/**
 * Restore an existing administrator session.
 */
export async function restoreSession() {
    try {
        const token = await refreshAccessToken();

        const response = await apiRequest(
            `${AUTH_ENDPOINT}/me`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const user = extractData(response).user;

        if (!user) {
            throw new Error(
                "Backend did not return the authenticated user."
            );
        }

        if (!isAuthorizedRole(user.role)) {
            throw new Error(
                "Administrator access is not permitted."
            );
        }

        currentUser = user;

        return user;
    } catch (error) {
        setAccessToken(null);
        currentUser = null;

        throw error;
    }
}

/**
 * Return the current access token or refresh it.
 */
export async function ensureAccessToken() {
    if (accessToken) {
        return accessToken;
    }

    return refreshAccessToken();
}

/**
 * Authenticated GET request for retrieving backend resources.
 */
export async function getEndpoint(path) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "GET"
    });
}

/**
 * Authenticated POST request.
 */
export async function postEndpoint(path, body = {}) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "POST",
        body
    });
}

/**
 * Authenticated PUT request.
 */
export async function putEndpoint(path, body = {}) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "PUT",
        body
    });
}

/**
 * Authenticated PATCH request.
 */
export async function patchEndpoint(path, body = {}) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "PATCH",
        body
    });
}

/**
 * Authenticated DELETE request.
 */
export async function deleteEndpoint(path) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "DELETE"
    });
}

/**
 * Logout and clear the refresh cookie through the backend.
 */
export async function logout() {
    const token = accessToken;

    try {
        await authRequest(
            `${AUTH_ENDPOINT}/logout`,
            {
                method: "POST",
                headers: token
                    ? {
                        Authorization: `Bearer ${token}`
                    }
                    : {}
            }
        );
    } catch (error) {
        console.warn("Backend logout request failed:", error);
    } finally {
        setAccessToken(null);
        currentUser = null;
        refreshPromise = null;
    }

    window.location.replace("login.html");
}

export function clearSession() {
    setAccessToken(null);
    currentUser = null;
}

export default {
    login,
    logout,
    restoreSession,
    refreshAccessToken,
    ensureAccessToken,
    getAccessToken,
    getCurrentUser,
    isAuthenticated,
    hasAdminAccess,
    getEndpoint,
    postEndpoint,
    putEndpoint,
    patchEndpoint,
    deleteEndpoint,
    clearSession
};
