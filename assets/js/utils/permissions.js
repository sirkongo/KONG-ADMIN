
import { ADMIN_ROLES } from "./constants.js";

const PAGE_PERMISSIONS = Object.freeze({
    dashboard: ADMIN_ROLES,

    vehicles: [
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    "vehicle-form": [
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    bookings: [
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    "booking-details": [
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    rentals: [
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    customers: [
        "support",
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    "customer-details": [
        "support",
        "fleet_manager",
        "administrator",
        "super_administrator"
    ],

    verification: [
        "verification_reviewer",
        "administrator",
        "super_administrator"
    ],

    payments: [
        "finance",
        "administrator",
        "super_administrator"
    ],

    transactions: [
        "finance",
        "administrator",
        "super_administrator"
    ],

    pricing: [
        "finance",
        "administrator",
        "super_administrator"
    ],

    promotions: [
        "administrator",
        "super_administrator"
    ],

    destinations: [
        "administrator",
        "super_administrator"
    ],

    notifications: [
        "support",
        "administrator",
        "super_administrator"
    ],

    messages: [
        "support",
        "administrator",
        "super_administrator"
    ],

    support: [
        "support",
        "administrator",
        "super_administrator"
    ],

    reviews: [
        "support",
        "administrator",
        "super_administrator"
    ],

    "website-content": [
        "administrator",
        "super_administrator"
    ],

    staff: [
        "super_administrator"
    ],

    "roles-permissions": [
        "super_administrator"
    ],

    reports: [
        "administrator",
        "super_administrator"
    ],

    settings: [
        "administrator",
        "super_administrator"
    ],

    "audit-logs": [
        "administrator",
        "super_administrator"
    ]
});

export function isAdminRole(role) {
    return ADMIN_ROLES.includes(String(role || "").toLowerCase());
}

export function canAccessPage(role, pageName) {
    const normalizedRole = String(role || "").toLowerCase();
    const allowedRoles = PAGE_PERMISSIONS[pageName];

    if (!isAdminRole(normalizedRole)) {
        return false;
    }

    if (!allowedRoles) {
        return false;
    }

    return allowedRoles.includes(normalizedRole);
}

export function getAllowedRoles(pageName) {
    return PAGE_PERMISSIONS[pageName] || [];
}

export function canAccessAnyPage(role, pages = []) {
    return pages.some((page) => canAccessPage(role, page));
}

export function getAccessiblePages(role) {
    return Object.keys(PAGE_PERMISSIONS).filter((page) =>
        canAccessPage(role, page)
    );
}

export default {
    isAdminRole,
    canAccessPage,
    getAllowedRoles,
    canAccessAnyPage,
    getAccessiblePages
};
