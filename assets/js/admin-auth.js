
import {
    API_BASE_URL,
    ADMIN_ROLES
} from "./utils/constants.js";

let accessToken = null;
let currentUser = null;
let refreshPromise = null;

// API_BASE_URL already contains /api/v1.
// Never append /api/v1 a second time.
const AUTH_ENDPOINT = "/auth";
const ADMIN_LOGIN_ENDPOINT = "/admin/login";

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
        body: options.body
            ? JSON.stringify(options.body)
            : undefined
    });

    let result = {};

    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || result.success === false) {
        const error = new Error(
            result.error?.message ||
            result.message ||
            "Authentication request failed."
        );

        error.status = response.status;
        error.code = result.error?.code || "AUTHENTICATION_FAILED";

        throw error;
    }

    return result;
}

function extractData(response) {
    return response?.data || {};
}

function getUserRole(user) {
    return String(
        user?.role ||
        user?.account?.role ||
        ""
    ).toLowerCase();
}

function isAuthorizedRole(role) {
    return ADMIN_ROLES.includes(
        String(role || "").toLowerCase()
    );
}

export function setAccessToken(token) {
    accessToken =
        typeof token === "string" && token.trim()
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
        isAuthorizedRole(getUserRole(currentUser))
    );
}

/* REFRESH ACCESS TOKEN */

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

/* ADMIN LOGIN */

export async function login(email, password) {
    const response = await authRequest(
        ADMIN_LOGIN_ENDPOINT,
        {
            method: "POST",
            body: { email, password }
        }
    );

    const data = extractData(response);
    const user = data.user;

    if (!data.accessToken || !user) {
        throw new Error(
            "The administrator login response is incomplete."
        );
    }

    const role = getUserRole(user);

    if (!isAuthorizedRole(role)) {
        setAccessToken(null);
        currentUser = null;

        throw new Error(
            "This account does not have administrator access."
        );
    }

    setAccessToken(data.accessToken);
    currentUser = {
        ...user,
        role
    };

    return currentUser;
}

/* RESTORE ADMIN SESSION */

export async function restoreSession() {
    try {
        await refreshAccessToken();

        const response = await fetch(
            getApiUrl(`${AUTH_ENDPOINT}/me`),
            {
                method: "GET",
                credentials: "include",
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.error?.message ||
                "Your session is no longer valid."
            );
        }

        const user = result.data?.user;
        const role = getUserRole(user);

        if (!user || !isAuthorizedRole(role)) {
            throw new Error(
                "Administrator access is not permitted."
            );
        }

        currentUser = {
            ...user,
            role
        };

        return currentUser;

    } catch (error) {
        setAccessToken(null);
        currentUser = null;
        throw error;
    }
}

/* ENSURE ACCESS TOKEN */

export async function ensureAccessToken() {
    if (accessToken) {
        return accessToken;
    }

    return refreshAccessToken();
}

/* LOGOUT */

export async function logout() {
    const token = accessToken;

    try {
        if (token) {
            await fetch(
                getApiUrl(`${AUTH_ENDPOINT}/logout`),
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
        }
    } finally {
        clearSession();
        window.location.replace("login.html");
    }
}

/* CLEAR LOCAL SESSION */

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
