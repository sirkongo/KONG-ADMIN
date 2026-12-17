
import {
    API_BASE_URL,
    API_PREFIX,
    ADMIN_ROLES
} from "./utils/constants.js";

/* =========================================================
   SIR KONG RIDES — ADMIN AUTHENTICATION
   File: assets/js/admin-auth.js
========================================================= */

const STORAGE_KEYS = {
    accessToken: "skr_admin_access_token",
    currentUser: "skr_admin_current_user",
    sessionActive: "skr_admin_session_active"
};

const AUTH_ENDPOINT = `${API_PREFIX.replace(/\/+$/, "")}/auth`;

let accessToken = null;
let currentUser = null;
let refreshPromise = null;

/* =========================================================
   SESSION STORAGE
========================================================= */

function getStorage() {
    try {
        return window.sessionStorage;
    } catch {
        return null;
    }
}

function saveSession() {
    const storage = getStorage();

    if (!storage) return;

    try {
        if (accessToken) {
            storage.setItem(STORAGE_KEYS.accessToken, accessToken);
            storage.setItem(STORAGE_KEYS.sessionActive, "true");
        }

        if (currentUser) {
            storage.setItem(
                STORAGE_KEYS.currentUser,
                JSON.stringify(currentUser)
            );
        }
    } catch (error) {
        console.warn("Unable to persist admin session:", error);
    }
}

function loadSession() {
    const storage = getStorage();

    if (!storage) return;

    try {
        accessToken = storage.getItem(STORAGE_KEYS.accessToken);

        const savedUser = storage.getItem(STORAGE_KEYS.currentUser);

        currentUser = savedUser
            ? JSON.parse(savedUser)
            : null;

        if (!accessToken) {
            currentUser = null;
        }
    } catch (error) {
        console.warn("Unable to restore saved admin session:", error);

        accessToken = null;
        currentUser = null;
    }
}

function clearStoredSession() {
    const storage = getStorage();

    if (!storage) return;

    try {
        Object.values(STORAGE_KEYS).forEach(key => {
            storage.removeItem(key);
        });
    } catch (error) {
        console.warn("Unable to clear stored session:", error);
    }
}

function persistSession() {
    saveSession();
}

// Restore the short-lived access token when a new page loads.
loadSession();

/* =========================================================
   API URL
========================================================= */

function getApiUrl(path) {
    const base = String(API_BASE_URL || "").replace(/\/+$/, "");
    const prefix = String(API_PREFIX || "").replace(/\/+$/, "");

    if (!base) {
        throw new Error("Backend API URL is not configured.");
    }

    const normalizedPath = path.startsWith("/")
        ? path
        : `/${path}`;

    const cleanPath =
        prefix &&
        base.endsWith(prefix) &&
        normalizedPath.startsWith(`${prefix}/`)
            ? normalizedPath.slice(prefix.length)
            : normalizedPath;

    return `${base}${cleanPath}`;
}

/* =========================================================
   RESPONSE HANDLING
========================================================= */

async function parseResponse(response) {
    const text = await response.text();

    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch {
            const error = new Error(
                `Invalid backend response (HTTP ${response.status}).`
            );

            error.status = response.status;
            throw error;
        }
    }

    if (!response.ok || result.success === false) {
        const error = new Error(
            result.error?.message ||
            result.message ||
            `Backend request failed (HTTP ${response.status}).`
        );

        error.status = response.status;
        error.code = result.error?.code || "REQUEST_FAILED";

        throw error;
    }

    return result;
}

/* =========================================================
   API REQUEST
========================================================= */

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

    let response;

    try {
        response = await fetch(url, {
            method: options.method || "GET",
            credentials: "include",
            headers,
            ...(options.body !== undefined
                ? { body: JSON.stringify(options.body) }
                : {})
        });
    } catch (error) {
        console.error("Backend connection failed:", error);

        throw new Error(
            "Unable to connect to the backend. Check your internet connection."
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

/* =========================================================
   ADMIN ROLE VALIDATION
========================================================= */

function isAuthorizedRole(role) {
    return ADMIN_ROLES.includes(
        String(role || "").toLowerCase()
    );
}

/* =========================================================
   ACCESS TOKEN MANAGEMENT
========================================================= */

export function setAccessToken(token) {
    accessToken =
        typeof token === "string" && token.trim()
            ? token.trim()
            : null;

    if (accessToken) {
        const storage = getStorage();

        try {
            storage?.setItem(
                STORAGE_KEYS.accessToken,
                accessToken
            );

            storage?.setItem(
                STORAGE_KEYS.sessionActive,
                "true"
            );
        } catch (error) {
            console.warn("Unable to save access token:", error);
        }
    } else {
        const storage = getStorage();

        try {
            storage?.removeItem(STORAGE_KEYS.accessToken);
        } catch {}
    }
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

/* =========================================================
   REFRESH ACCESS TOKEN
========================================================= */

export async function refreshAccessToken() {
    // Prevent duplicate refresh requests on the same page.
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

            // Clear the session only when authentication is rejected.
            if ([400, 401, 403].includes(error.status)) {
                clearSession();
            }

            throw error;

        } finally {
            refreshPromise = null;
        }
    })();

    return refreshPromise;
}

/* =========================================================
   ADMIN LOGIN
========================================================= */

export async function login(email, password) {
    if (!email || !password) {
        throw new Error("Email and password are required.");
    }

    // Remove any previous administrator session.
    clearSession();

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

        clearSession();

        throw new Error(
            "This account does not have administrator access."
        );
    }

    accessToken = data.accessToken;
    currentUser = user;

    persistSession();

    return user;
}

/* =========================================================
   RESTORE ADMIN SESSION
========================================================= */

export async function restoreSession() {
    const storage = getStorage();

    const previousSession = storage?.getItem(
        STORAGE_KEYS.sessionActive
    ) === "true";

    // Never refresh when no previous admin session exists.
    if (!accessToken && !previousSession) {
        throw new Error("No active administrator session.");
    }

    try {
        let response;

        // First try the existing access token.
        if (accessToken) {
            try {
                response = await apiRequest(
                    `${AUTH_ENDPOINT}/me`,
                    {
                        method: "GET"
                    }
                );
            } catch (error) {

                if (error.status !== 401) {
                    throw error;
                }

                // Access token expired: refresh it once.
                const newToken = await refreshAccessToken();

                response = await apiRequest(
                    `${AUTH_ENDPOINT}/me`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${newToken}`
                        }
                    }
                );
            }
        } else {
            // Recover an existing session if its access token is missing.
            const newToken = await refreshAccessToken();

            response = await apiRequest(
                `${AUTH_ENDPOINT}/me`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${newToken}`
                    }
                }
            );
        }

        const user = extractData(response).user;

        if (!user) {
            throw new Error(
                "Backend did not return the authenticated user."
            );
        }

        if (!isAuthorizedRole(user.role)) {
            clearSession();

            throw new Error(
                "Administrator access is not permitted."
            );
        }

        currentUser = user;

        persistSession();

        return user;

    } catch (error) {

        if ([400, 401, 403].includes(error.status)) {
            clearSession();
        }

        throw error;
    }
}

/* =========================================================
   ENSURE ACCESS TOKEN
========================================================= */

export async function ensureAccessToken() {
    if (accessToken) {
        return accessToken;
    }

    const storage = getStorage();

    const previousSession = storage?.getItem(
        STORAGE_KEYS.sessionActive
    ) === "true";

    if (!previousSession) {
        throw new Error("Administrator authentication is required.");
    }

    return refreshAccessToken();
}

/* =========================================================
   AUTHENTICATED API HELPERS
========================================================= */

export async function getEndpoint(path) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "GET"
    });
}

export async function postEndpoint(path, body = {}) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "POST",
        body
    });
}

export async function putEndpoint(path, body = {}) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "PUT",
        body
    });
}

export async function patchEndpoint(path, body = {}) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "PATCH",
        body
    });
}

export async function deleteEndpoint(path) {
    await ensureAccessToken();

    return apiRequest(path, {
        method: "DELETE"
    });
}

/* =========================================================
   LOGOUT
========================================================= */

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
        clearSession();
        window.location.replace("login.html");
    }
}

/* =========================================================
   CLEAR SESSION
========================================================= */

export function clearSession() {
    accessToken = null;
    currentUser = null;

    clearStoredSession();
}

/* =========================================================
   DEFAULT EXPORT
========================================================= */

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
