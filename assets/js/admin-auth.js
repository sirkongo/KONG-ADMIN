
import {
    API_BASE_URL,
    ADMIN_ROLES
} from "./utils/constants.js";

let accessToken = null;
let currentUser = null;
let refreshPromise = null;

// API_BASE_URL already includes /api/v1.
// The backend must map /auth/login to adminLogin.
const AUTH_ENDPOINT = "/auth";

/* =========================================================
   API URL
========================================================= */

function getApiUrl(path) {
    const baseUrl = String(API_BASE_URL || "").replace(/\/+$/, "");
    const endpoint = path.startsWith("/") ? path : `/${path}`;

    return `${baseUrl}${endpoint}`;
}

/* =========================================================
   AUTHENTICATION REQUEST
========================================================= */

async function authRequest(path, options = {}) {
    const headers = {
        Accept: "application/json",
        ...(options.headers || {})
    };

    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(getApiUrl(path), {
        method: options.method || "POST",
        credentials: "include",
        headers,
        body: options.body !== undefined
            ? JSON.stringify(options.body)
            : undefined
    });

    let result = {};

    try {
        const responseText = await response.text();

        if (responseText) {
            result = JSON.parse(responseText);
        }
    } catch {
        throw new Error(
            "The server returned an invalid response."
        );
    }

    if (!response.ok || result.success === false) {
        const error = new Error(
            result.error?.message ||
            result.message ||
            `Authentication request failed (${response.status}).`
        );

        error.status = response.status;
        error.code =
            result.error?.code ||
            "AUTHENTICATION_FAILED";

        throw error;
    }

    return result;
}

/* =========================================================
   RESPONSE HELPERS
========================================================= */

function extractData(response) {
    return response?.data || {};
}

function getUserRole(user) {
    return String(
        user?.role ||
        user?.account?.role ||
        ""
    ).trim().toLowerCase();
}

function isAuthorizedRole(role) {
    return Array.isArray(ADMIN_ROLES) &&
        ADMIN_ROLES.includes(
            String(role || "").trim().toLowerCase()
        );
}

/* =========================================================
   ACCESS TOKEN
========================================================= */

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

/* =========================================================
   REFRESH ACCESS TOKEN
========================================================= */

export async function refreshAccessToken() {
    // Prevent multiple simultaneous refresh requests.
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

            if (
                typeof data.accessToken !== "string" ||
                !data.accessToken.trim()
            ) {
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

/* =========================================================
   ADMIN LOGIN
========================================================= */

export async function login(email, password) {
    if (
        typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string" ||
        !password
    ) {
        throw new Error(
            "Please enter your email address and password."
        );
    }

    // POST /api/v1/auth/login
    // Backend route must use authController.adminLogin.

    const response = await authRequest(
        `${AUTH_ENDPOINT}/login`,
        {
            method: "POST",
            body: {
                email: email.trim().toLowerCase(),
                password
            }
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
        clearSession();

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

/* =========================================================
   RESTORE ADMIN SESSION
========================================================= */

export async function restoreSession() {
    try {
        // The browser sends the HttpOnly refresh cookie.
        // The refresh token is never read by JavaScript.

        await refreshAccessToken();

        const response = await authRequest(
            `${AUTH_ENDPOINT}/me`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        );

        const data = extractData(response);
        const user = data.user;

        if (!user) {
            throw new Error(
                "The server did not return the authenticated user."
            );
        }

        const role = getUserRole(user);

        if (!isAuthorizedRole(role)) {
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
        clearSession();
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

    return refreshAccessToken();
}

/* =========================================================
   LOGOUT
========================================================= */

export async function logout() {
    const token = accessToken;

    try {
        // Always contact the backend so it can clear the
        // HttpOnly refresh cookie, even if no access token
        // remains in JavaScript memory.

        await fetch(
            getApiUrl(`${AUTH_ENDPOINT}/logout`),
            {
                method: "POST",
                credentials: "include",
                headers: {
                    Accept: "application/json",
                    ...(token
                        ? {
                            Authorization: `Bearer ${token}`
                        }
                        : {})
                }
            }
        );

    } catch (error) {
        console.error(
            "Backend logout request failed:",
            error
        );

    } finally {
        clearSession();
        window.location.replace("login.html");
    }
}

/* =========================================================
   CLEAR LOCAL SESSION
========================================================= */

export function clearSession() {
    setAccessToken(null);
    currentUser = null;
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
    clearSession
};
