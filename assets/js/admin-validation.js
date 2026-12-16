
import * as Validators from "./utils/validators.js";

export function validateField(input, rules = {}) {
    if (!input) {
        return { valid: false, message: "The field could not be found." };
    }

    const value = input.value;
    let result = { valid: true, message: "" };

    if (rules.required && Validators.isEmpty(value)) {
        result = { valid: false, message: rules.message || "This field is required." };
    } else if (rules.email && value && !Validators.isEmail(value)) {
        result = { valid: false, message: "Enter a valid email address." };
    } else if (rules.phone && value && !Validators.isPhone(value)) {
        result = { valid: false, message: "Enter a valid phone number." };
    } else if (rules.minLength && value.length < rules.minLength) {
        result = {
            valid: false,
            message: `Enter at least ${rules.minLength} characters.`
        };
    } else if (rules.maxLength && value.length > rules.maxLength) {
        result = {
            valid: false,
            message: `Enter no more than ${rules.maxLength} characters.`
        };
    } else if (rules.number && value && !Validators.isNumber(value)) {
        result = { valid: false, message: "Enter a valid number." };
    } else if (rules.min !== undefined && Number(value) < rules.min) {
        result = { valid: false, message: `The minimum value is ${rules.min}.` };
    } else if (rules.max !== undefined && Number(value) > rules.max) {
        result = { valid: false, message: `The maximum value is ${rules.max}.` };
    } else if (rules.pattern && value && !rules.pattern.test(value)) {
        result = { valid: false, message: rules.patternMessage || "The value is invalid." };
    }

    input.setAttribute("aria-invalid", String(!result.valid));

    const errorId = input.dataset.errorTarget;
    const errorElement = errorId
        ? document.getElementById(errorId)
        : input.parentElement?.querySelector(".field-error");

    if (errorElement) {
        errorElement.textContent = result.message;
        errorElement.hidden = result.valid;
    }

    return result;
}

export function validateForm(form, schema = {}) {
    if (!form) {
        return { valid: false, errors: ["Form not found."] };
    }

    const errors = [];

    Object.entries(schema).forEach(([fieldName, rules]) => {
        const input = form.elements.namedItem(fieldName);

        const result = validateField(input, rules);

        if (!result.valid) {
            errors.push({
                field: fieldName,
                message: result.message
            });
        }
    });

    return {
        valid: errors.length === 0,
        errors
    };
}

export function clearValidation(form) {
    if (!form) return;

    form.querySelectorAll("[aria-invalid='true']").forEach((input) => {
        input.setAttribute("aria-invalid", "false");
    });

    form.querySelectorAll(".field-error").forEach((element) => {
        element.textContent = "";
        element.hidden = true;
    });
}

export function attachLiveValidation(form, schema = {}) {
    if (!form || form.dataset.validationAttached === "true") {
        return;
    }

    form.dataset.validationAttached = "true";

    Object.entries(schema).forEach(([fieldName, rules]) => {
        const input = form.elements.namedItem(fieldName);

        input?.addEventListener("blur", () => {
            validateField(input, rules);
        });
    });
}

export default {
    validateField,
    validateForm,
    clearValidation,
    attachLiveValidation
};
