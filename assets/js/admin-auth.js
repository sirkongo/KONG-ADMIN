
import {
    API_BASE_URL,
    API_PREFIX,
    ADMIN_ROLES
} from "./utils/constants.js";

let accessToken = null;
let currentUser = null;
let refreshPromise = null;

const AUTH_ENDPOINT = `${API_PREFIX}/auth`;

function getApiUrl(path) {
    return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

async function authRequest(path, options = {}) {
    const url = getApiUrl(path);
    let response;

    try {
        response = await fetch(url, {
            method: options.method || "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            },
            body: options.body !== undefined
                ? JSON.stringify(options.body)
                : undefined
        });
    } catch (error) {
        console.error("Authentication network request failed:", {
            url,
            method: options.method || "POST",
            error
        });

        throw new Error(
            "Unable to connect to the authentication server. Please check your internet connection and try again."
        );
    }

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(
            `The authentication server returned an invalid response (HTTP ${response.status}).`
        );
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.error?.message ||
            result.message ||
            `Authentication request failed (HTTP ${response.status}).`
        );
    }

    return result;
}

async function apiRequest(path, options = {}) {
    const url = getApiUrl(path);

    try {
        const response = await fetch(url, {
            ...options,
            credentials: "include"
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error(
                `The server returned an invalid response (HTTP ${response.status}).`
            );
        }

        if (!response.ok || result.success === false) {
            throw new Error(
                result.error?.message ||
                result.message ||
                `Request failed (HTTP ${response.status}).`
            );
        }

        return result;
    } catch (error) {
        if (
            error instanceof TypeError ||
            error.message === "Failed to fetch" ||
            error.message === "Load failed"
        ) {
            console.error("API network request failed:", {
                url,
                error
            });

            throw new Error(
                "Unable to connect to the server. Please try again."
            );
        }

        throw error;
    }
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
                throw new Error(
                    "The server did not provide an access token."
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
            "The login response is incomplete."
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
                "Unable to revoke unauthorized login session:",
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

export async function restoreSession() {
    try {
        const token = await refreshAccessToken();

        const result = await apiRequest(
            `${AUTH_ENDPOINT}/me`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const user = result.data?.user;

        if (!user) {
            throw new Error(
                "The server did not return the authenticated user."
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

export async function ensureAccessToken() {
    if (accessToken) {
        return accessToken;
    }

    return refreshAccessToken();
}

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
        console.warn(
            "Server logout request failed:",
            error
        );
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
    clearSession
};
