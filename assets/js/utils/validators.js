
export function isEmpty(value) {
    return value === null ||
        value === undefined ||
        String(value).trim() === "";
}

export function isEmail(value) {
    if (typeof value !== "string") return false;

    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isPhone(value) {
    if (typeof value !== "string") return false;

    const normalized = value.replace(/[\s().-]/g, "");

    return /^\+?[0-9]{7,15}$/.test(normalized);
}

export function isNumber(value) {
    if (isEmpty(value)) return false;

    return Number.isFinite(Number(value));
}

export function isPositiveNumber(value) {
    return isNumber(value) && Number(value) > 0;
}

export function isNonNegativeNumber(value) {
    return isNumber(value) && Number(value) >= 0;
}

export function isInteger(value) {
    return isNumber(value) && Number.isInteger(Number(value));
}

export function isUrl(value) {
    if (typeof value !== "string" || !value.trim()) return false;

    try {
        const url = new URL(value);

        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
}

export function isDate(value) {
    if (!value) return false;

    const date = new Date(value);

    return !Number.isNaN(date.getTime());
}

export function isDateRangeValid(start, end) {
    if (!isDate(start) || !isDate(end)) return false;

    return new Date(end).getTime() >= new Date(start).getTime();
}

export function isWithinLength(value, min = 0, max = Infinity) {
    if (typeof value !== "string") return false;

    return value.length >= min && value.length <= max;
}

export function isStrongPassword(value) {
    if (typeof value !== "string" || value.length < 10) {
        return false;
    }

    return (
        /[a-z]/.test(value) &&
        /[A-Z]/.test(value) &&
        /[0-9]/.test(value)
    );
}

export function isAllowedFile(file, options = {}) {
    if (!(file instanceof File)) return false;

    const maxSize = options.maxSize || 5 * 1024 * 1024;
    const allowedTypes = options.allowedTypes || [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    return (
        file.size > 0 &&
        file.size <= maxSize &&
        allowedTypes.includes(file.type)
    );
}

export function sanitizePlainText(value, maxLength = 5000) {
    if (typeof value !== "string") return "";

    return value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
        .trim()
        .slice(0, maxLength);
}

export default {
    isEmpty,
    isEmail,
    isPhone,
    isNumber,
    isPositiveNumber,
    isNonNegativeNumber,
    isInteger,
    isUrl,
    isDate,
    isDateRangeValid,
    isWithinLength,
    isStrongPassword,
    isAllowedFile,
    sanitizePlainText
};
