
import {
    API_BASE_URL,
    API_PREFIX,
    ADMIN_ROLES,
    STORAGE_KEYS
} from "./utils/constants.js";

let accessToken = null;
let currentUser = null;
let refreshPromise = null;

const AUTH_ENDPOINT = `${API_PREFIX}/auth`;

function getApiUrl(path) {
    return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

async function authRequest(path, options = {}) {
    const response = await fetch(getApiUrl(path), {
        method: options.method || "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        },
        body: options.body ? JSON.stringify(options.body) : undefined
    });

    let result = {};

    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.error?.message ||
            result.message ||
            "Authentication request failed."
        );
    }

    return result;
}

function extractData(response) {
    return response?.data || {};
}

function isAuthorizedRole(role) {
    return ADMIN_ROLES.includes(String(role || "").toLowerCase());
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

export async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        try {
            const response = await authRequest(
                `${AUTH_ENDPOINT}/refresh`,
                { method: "POST" }
            );

            const data = extractData(response);

            if (!data.accessToken) {
                throw new Error("The server did not provide an access token.");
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

export async function login(email, password) {
    const response = await authRequest(`${AUTH_ENDPOINT}/login`, {
        method: "POST",
        body: { email, password }
    });

    const data = extractData(response);
    const user = data.user;

    if (!data.accessToken || !user) {
        throw new Error("The login response is incomplete.");
    }

    if (!isAuthorizedRole(user.role)) {
        setAccessToken(data.accessToken);

        try {
            await authRequest(`${AUTH_ENDPOINT}/logout`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${data.accessToken}`
                }
            });
        } catch {
            // Access is still denied locally.
        }

        setAccessToken(null);
        throw new Error("This account does not have administrator access.");
    }

    setAccessToken(data.accessToken);
    currentUser = user;

    return user;
}

export async function restoreSession() {
    try {
        await refreshAccessToken();

        const response = await fetch(getApiUrl(`${AUTH_ENDPOINT}/me`), {
            method: "GET",
            credentials: "include",
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.error?.message || "Your session is no longer valid."
            );
        }

        const user = result.data?.user;

        if (!user || !isAuthorizedRole(user.role)) {
            throw new Error("Administrator access is not permitted.");
        }

        currentUser = user;
        return user;
    } catch (error) {
        setAccessToken(null);
        currentUser = null;
        throw error;
    }
}

export async function ensureAccessToken() {
    if (accessToken) {
        return accessToken;
    }

    return refreshAccessToken();
}

export async function logout() {
    const token = accessToken;

    try {
        if (token) {
            await fetch(getApiUrl(`${AUTH_ENDPOINT}/logout`), {
                method: "POST",
                credentials: "include",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
        }
    } finally {
        setAccessToken(null);
        currentUser = null;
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
    clearSession
};
