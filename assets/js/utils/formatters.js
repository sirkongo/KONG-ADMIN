
import {
    DEFAULT_CURRENCY,
    DATE_FORMAT,
    ROLE_LABELS
} from "./constants.js";

export function formatCurrency(value, currency = DEFAULT_CURRENCY) {
    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    try {
        return new Intl.NumberFormat("en-UG", {
            style: "currency",
            currency,
            maximumFractionDigits: 0
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString("en-UG")}`;
    }
}

export function formatDate(value, options = DATE_FORMAT.date) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(DATE_FORMAT.locale, options).format(date);
}

export function formatDateTime(value) {
    return formatDate(value, DATE_FORMAT.dateTime);
}

export function formatNumber(value, maximumFractionDigits = 0) {
    const number = Number(value);

    if (!Number.isFinite(number)) return "—";

    return new Intl.NumberFormat("en-UG", {
        maximumFractionDigits
    }).format(number);
}

export function formatPercentage(value, maximumFractionDigits = 1) {
    const number = Number(value);

    if (!Number.isFinite(number)) return "—";

    return `${number.toFixed(maximumFractionDigits)}%`;
}

export function formatPhone(value) {
    if (!value) return "—";

    return String(value).trim();
}

export function formatName(firstName, lastName) {
    return [firstName, lastName]
        .filter(Boolean)
        .map((part) => String(part).trim())
        .filter(Boolean)
        .join(" ") || "—";
}

export function formatRole(role) {
    if (!role) return "—";

    return ROLE_LABELS[role] ||
        String(role).replaceAll("_", " ").replace(/\b\w/g, (letter) =>
            letter.toUpperCase()
        );
}

export function formatStatus(status) {
    if (!status) return "Unknown";

    return String(status)
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function truncateText(value, maxLength = 80) {
    if (!value) return "—";

    const text = String(value);

    if (text.length <= maxLength) return text;

    return `${text.slice(0, maxLength - 1)}…`;
}

export function formatFileSize(bytes) {
    const size = Number(bytes);

    if (!Number.isFinite(size) || size < 0) return "—";
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(start, end) {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate < startDate
    ) {
        return "—";
    }

    const days = Math.ceil(
        (endDate.getTime() - startDate.getTime()) / 86400000
    );

    return `${days} ${days === 1 ? "day" : "days"}`;
}

export default {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
    formatPercentage,
    formatPhone,
    formatName,
    formatRole,
    formatStatus,
    truncateText,
    formatFileSize,
    formatDuration
};
