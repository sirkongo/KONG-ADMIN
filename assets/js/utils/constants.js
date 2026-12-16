
/**
 * SIR KONG RIDES — ADMINISTRATION
 * Application-wide constants and configuration.
 */

export const APP_NAME = "SIR KONG RIDES Administration";

/* =========================================================
   API CONFIGURATION
========================================================= */

export const API_PREFIX = "/api/v1";

function resolveApiBaseUrl() {
    // SIR KONG RIDES PRODUCTION BACKEND URL
    // Keep this as the base URL only. API_PREFIX is appended below.
    const configured =
        "https://sir-kong-backend-production.up.railway.app/api/v1";

    const base = configured || window.location.origin;

    return String(base).trim().replace(/\/+$/, "");
}

export const API_BASE_URL = `${resolveApiBaseUrl()}${API_PREFIX}`;

/* =========================================================
   LOCAL STORAGE KEYS
========================================================= */

export const STORAGE_KEYS = Object.freeze({
    // Authentication tokens are intentionally not stored here.
    sidebarCollapsed: "skr_admin_sidebar_collapsed"
});

/* =========================================================
   ADMIN ROLES
========================================================= */

export const ADMIN_ROLES = Object.freeze([
    "fleet_manager",
    "support",
    "verification_reviewer",
    "finance",
    "administrator",
    "super_administrator"
]);

export const ROLE_LABELS = Object.freeze({
    fleet_manager: "Fleet Manager",
    support: "Support",
    verification_reviewer: "Verification Reviewer",
    finance: "Finance",
    administrator: "Administrator",
    super_administrator: "Super Administrator"
});

/* =========================================================
   BOOKING STATUSES
========================================================= */

export const BOOKING_STATUSES = Object.freeze([
    "pending",
    "confirmed",
    "awaiting_payment",
    "active",
    "completed",
    "cancelled",
    "rejected"
]);

/* =========================================================
   PAYMENT STATUSES
========================================================= */

export const PAYMENT_STATUSES = Object.freeze([
    "pending",
    "processing",
    "paid",
    "failed",
    "cancelled",
    "refunded"
]);

/* =========================================================
   VERIFICATION STATUSES
========================================================= */

export const VERIFICATION_STATUSES = Object.freeze([
    "pending",
    "under_review",
    "approved",
    "rejected",
    "resubmission_required"
]);

/* =========================================================
   PAGINATION
========================================================= */

export const PAGINATION = Object.freeze({
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100
});

/* =========================================================
   DATE AND TIME FORMATTING
========================================================= */

export const DATE_FORMAT = Object.freeze({
    locale: "en-UG",

    date: Object.freeze({
        year: "numeric",
        month: "short",
        day: "numeric"
    }),

    dateTime: Object.freeze({
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    })
});

/* =========================================================
   CURRENCY
========================================================= */

export const DEFAULT_CURRENCY = "UGX";

/* =========================================================
   ADMIN PAGE TITLES
========================================================= */

export const PAGE_TITLES = Object.freeze({
    dashboard: "Dashboard",
    vehicles: "Vehicles",
    "vehicle-form": "Vehicle Form",
    bookings: "Bookings",
    "booking-details": "Booking Details",
    rentals: "Rentals",
    customers: "Customers",
    "customer-details": "Customer Details",
    verification: "Verification",
    payments: "Payments",
    transactions: "Transactions",
    pricing: "Pricing",
    promotions: "Promotions",
    destinations: "Destinations",
    notifications: "Notifications",
    messages: "Messages",
    support: "Support",
    reviews: "Reviews",
    "website-content": "Website Content",
    staff: "Staff",
    "roles-permissions": "Roles & Permissions",
    reports: "Reports",
    settings: "Settings",
    "audit-logs": "Audit Logs"
});
