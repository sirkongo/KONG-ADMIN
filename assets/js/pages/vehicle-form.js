
/* =========================================================
   SIR KONG RIDES — VEHICLE FORM
   File: assets/js/pages/vehicle-form.js

   Features:
   - Load vehicle categories
   - Upload main and gallery images
   - Create vehicles
   - Update existing vehicles
   - Preserve existing HTML IDs and form hooks
   - Display backend errors

   IMPORTANT:
   Existing HTML IDs are preserved.
========================================================= */

const $ = (id) => document.getElementById(id);

const API = () => window.AdminAPI;

const CURRENCY = "UGX";

let existingVehicle = null;
let existingImages = [];
let categories = [];
let submitting = false;

/* =========================================================
   ALERTS
========================================================= */

function showAlert(message, type = "info") {
    const el = $("vehicleFormAlert");

    if (!el) {
        console[type === "error" ? "error" : "log"](message);
        return;
    }

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;

    el.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

function hideAlert() {
    const el = $("vehicleFormAlert");

    if (el) {
        el.hidden = true;
    }
}

function setLoading(value) {
    const loading = $("vehicleFormLoading");
    const button = $("saveVehicleButton");

    if (loading) {
        loading.hidden = !value;
    }

    if (button) {
        button.disabled = value;
        button.textContent = value
            ? "Saving Vehicle..."
            : "Save Vehicle";
    }

    submitting = value;
}

/* =========================================================
   HELPERS
========================================================= */

function getVehicleId() {
    return new URLSearchParams(
        window.location.search
    ).get("id");
}

function numberValue(id, fallback = null) {
    const value = $(id)?.value?.trim();

    if (value === undefined || value === "") {
        return fallback;
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : fallback;
}

function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
}

function normalizeResponse(result) {
    let data = result;

    for (let i = 0; i < 4; i++) {
        if (
            data &&
            typeof data === "object" &&
            !Array.isArray(data) &&
            Object.prototype.hasOwnProperty.call(data, "data")
        ) {
            data = data.data;
        } else {
            break;
        }
    }

    return data;
}

function getErrorMessage(error) {
    const response = normalizeResponse(
        error?.response?.data || error?.data
    );

    if (typeof response === "string") {
        return response;
    }

    if (Array.isArray(response?.errors)) {
        return response.errors
            .map(item =>
                item.message ||
                item.msg ||
                String(item)
            )
            .join(". ");
    }

    return (
        response?.message ||
        response?.error ||
        error?.message ||
        "An unexpected error occurred."
    );
}

function getCategoryId(category) {
    return String(
        category?.categoryId ||
        category?.id ||
        category?.key ||
        ""
    );
}

function getCategoryName(category) {
    return (
        category?.name ||
        category?.displayName ||
        category?.title ||
        category?.label ||
        ""
    );
}

function getImageUrl(image) {
    return (
        image?.url ||
        image?.secureUrl ||
        image?.imageUrl ||
        ""
    );
}

/* =========================================================
   CATEGORY RESPONSE NORMALIZATION

   Supports:
   - Array of categories
   - { categories: [] }
   - { items: [] }
   - { data: [] }
   - Firebase object records
========================================================= */

function extractCategories(response) {
    const data = normalizeResponse(response);

    if (Array.isArray(data)) {
        return data;
    }

    if (!data || typeof data !== "object") {
        return [];
    }

    const possibleArrays = [
        data.categories,
        data.items,
        data.results,
        data.records,
        data.vehicles
    ];

    for (const value of possibleArrays) {
        if (Array.isArray(value)) {
            return value;
        }
    }

    /*
     * Firebase Realtime Database may return:
     *
     * {
     *   "category-id-1": {...},
     *   "category-id-2": {...}
     * }
     *
     * Convert that structure into an array while
     * preserving each Firebase key.
     */

    const reservedKeys = [
        "success",
        "message",
        "status",
        "count",
        "pagination"
    ];

    const entries = Object.entries(data)
        .filter(([key, value]) =>
            !reservedKeys.includes(key) &&
            value &&
            typeof value === "object" &&
            !Array.isArray(value)
        );

    if (entries.length) {
        return entries.map(([key, value]) => ({
            ...value,
            categoryId:
                value.categoryId ||
                value.id ||
                key
        }));
    }

    return [];
}

/* =========================================================
   ADMIN API VALIDATION
========================================================= */

function validateAdminAPI() {
    const api = API();

    if (!api) {
        throw new Error(
            "AdminAPI is not initialized. Check your admin API script."
        );
    }

    const requiredMethods = [
        "request",
        "upload",
        "post",
        "put"
    ];

    const missing = requiredMethods.filter(
        method => typeof api[method] !== "function"
    );

    if (missing.length) {
        throw new Error(
            `AdminAPI is missing: ${missing.join(", ")}.`
        );
    }

    return api;
}

/* =========================================================
   CATEGORY LOADING

   Existing HTML ID:
   vehicleCategory

   Endpoint:
   GET /vehicles/categories
========================================================= */

async function loadVehicleCategories(selectedCategory = "") {
    const select = $("vehicleCategory");

    if (!select) {
        console.error(
            "Vehicle category select was not found. Expected ID: vehicleCategory"
        );

        return;
    }

    try {
        const result = await API().request(
            "/vehicles/categories"
        );

        console.log(
            "Vehicle categories API response:",
            result
        );

        categories = extractCategories(result);

        select.replaceChildren();

        const placeholder = document.createElement("option");

        placeholder.value = "";
        placeholder.textContent = "Select category";

        select.appendChild(placeholder);

        categories.forEach(category => {
            const id = getCategoryId(category);
            const name = getCategoryName(category);

            if (!id || !name) {
                console.warn(
                    "Skipping invalid vehicle category:",
                    category
                );

                return;
            }

            const option = document.createElement("option");

            option.value = id;
            option.textContent = name;

            select.appendChild(option);
        });

        if (selectedCategory) {
            const exists = Array.from(
                select.options
            ).some(option =>
                option.value === String(selectedCategory)
            );

            if (exists) {
                select.value = String(selectedCategory);
            } else {
                showAlert(
                    "The existing vehicle category is not available. Please check the category records.",
                    "warning"
                );
            }
        }

        if (!categories.length) {
            showAlert(
                "No vehicle categories were returned by the backend. Check the vehicle categories endpoint.",
                "warning"
            );
        }

    } catch (error) {
        console.error(
            "Vehicle category loading error:",
            error
        );

        showAlert(
            getErrorMessage(error) ||
            "Unable to load vehicle categories.",
            "error"
        );
    }
}

/* =========================================================
   IMAGE PREVIEWS
========================================================= */

function previewImage(inputId, previewId) {
    const input = $(inputId);
    const preview = $(previewId);

    if (!input || !preview) return;

    input.addEventListener("change", () => {
        const file = input.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            showAlert(
                "Please select a valid image.",
                "error"
            );

            input.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            preview.src = reader.result;
            preview.hidden = false;
        };

        reader.onerror = () => {
            showAlert(
                "Unable to preview the selected image.",
                "error"
            );
        };

        reader.readAsDataURL(file);
    });
}

/* =========================================================
   IMAGE UPLOAD

   Backend:
   POST /uploads/public-image

   Multipart fields:
   file
   purpose
========================================================= */

async function uploadVehicleImage(file, purpose) {
    if (!file) return null;

    const formData = new FormData();

    formData.append("file", file);
    formData.append("purpose", purpose);

    const result = await API().upload(
        "/uploads/public-image",
        formData
    );

    const data = normalizeResponse(result);

    const imageData = data?.image || data;

    const url = getImageUrl(imageData);

    if (!url || !/^https:\/\//i.test(url)) {
        throw new Error(
            `Image upload failed for ${file.name}. No valid HTTPS image URL was returned.`
        );
    }

    return {
        url,
        alt: file.name || "Vehicle image",
        isPrimary: false
    };
}

/* =========================================================
   PREPARE VEHICLE IMAGES
========================================================= */

async function prepareVehicleImages(isEditing) {
    const mainFile = $("vehicleMainImage")?.files?.[0];

    if (!isEditing && !mainFile) {
        throw new Error(
            "Please select a main vehicle image."
        );
    }

    let images = existingImages.map(image => ({
        ...image
    }));

    if (mainFile) {
        const uploaded = await uploadVehicleImage(
            mainFile,
            "public_vehicle_photos"
        );

        uploaded.isPrimary = true;

        images = [
            uploaded,
            ...images.filter(image => !image.isPrimary)
        ];
    }

    const subImages = [];

    for (let i = 1; i <= 4; i++) {
        const file = $(`vehicleSubImage${i}`)?.files?.[0];

        if (!file) continue;

        const uploaded = await uploadVehicleImage(
            file,
            "public_gallery_images"
        );

        uploaded.isPrimary = false;

        subImages.push(uploaded);
    }

    if (subImages.length) {
        const mainImage = images.find(
            image => image.isPrimary
        );

        const gallery = images.filter(
            image => !image.isPrimary
        );

        images = [
            ...(mainImage ? [mainImage] : []),
            ...gallery,
            ...subImages
        ];
    }

    if (!images.length) {
        throw new Error(
            "At least one vehicle image is required."
        );
    }

    if (!images.some(image => image.isPrimary)) {
        images[0].isPrimary = true;
    }

    return images;
}

/* =========================================================
   FEATURES
========================================================= */

function getSelectedFeatures() {
    const features = [];

    const featureIds = [
        "vehicleHasAC",
        "vehicleHasGPS",
        "vehicleHasBluetooth",
        "vehicleHasUSB"
    ];

    featureIds.forEach(id => {
        const checkbox = $(id);

        if (checkbox?.checked) {
            features.push(checkbox.value);
        }
    });

    return features;
}

/* =========================================================
   FORM VALIDATION
========================================================= */

function validateVehicleForm(isEditing) {
    const requiredFields = [
        "vehicleName",
        "vehicleMake",
        "vehicleModel",
        "vehicleYear",
        "vehicleRegistration",
        "vehicleCategory",
        "vehicleTransmission",
        "vehicleFuelType",
        "vehicleSeats",
        "vehicleDailyPrice"
    ];

    for (const id of requiredFields) {
        const field = $(id);

        if (!field || !String(field.value).trim()) {
            field?.focus();

            const label =
                field?.labels?.[0]?.textContent?.trim() || id;

            throw new Error(
                `Please complete the ${label} field.`
            );
        }
    }

    if (!isEditing && !$("vehicleMainImage")?.files?.length) {
        throw new Error(
            "A main vehicle image is required."
        );
    }

    const year = numberValue("vehicleYear");

    if (
        !Number.isInteger(year) ||
        year < 1886 ||
        year > new Date().getFullYear() + 1
    ) {
        throw new Error(
            "Please enter a valid vehicle year."
        );
    }

    const seats = numberValue("vehicleSeats");

    if (!Number.isInteger(seats) || seats < 1) {
        throw new Error(
            "Please enter a valid passenger capacity."
        );
    }

    const numericFields = [
        "vehicleHourlyPrice",
        "vehicleDailyPrice",
        "vehicleWeeklyPrice",
        "vehicleMonthlyPrice",
        "vehicleSecurityDeposit",
        "vehicleMileage",
        "vehicleDoors",
        "vehicleLuggageCapacity"
    ];

    numericFields.forEach(id => {
        const field = $(id);

        if (!field || !field.value.trim()) return;

        const value = Number(field.value);

        if (
            !Number.isSafeInteger(value) ||
            value < 0
        ) {
            throw new Error(
                `Please enter a valid value for ${field.labels?.[0]?.textContent?.trim() || id}.`
            );
        }
    });

    return true;
}

/* =========================================================
   BUILD VEHICLE PAYLOAD
========================================================= */

function buildVehiclePayload(images) {
    const payload = {
        name: $("vehicleName").value.trim(),

        make: $("vehicleMake").value.trim(),

        model: $("vehicleModel").value.trim(),

        year: numberValue("vehicleYear"),

        categoryId: $("vehicleCategory").value,

        description:
            $("vehicleDescription")?.value.trim() || "",

        registrationNumber:
            $("vehicleRegistration").value.trim(),

        transmission:
            $("vehicleTransmission").value,

        fuelType:
            $("vehicleFuelType").value,

        seats:
            numberValue("vehicleSeats"),

        doors:
            numberValue("vehicleDoors"),

        luggageCapacity:
            numberValue("vehicleLuggageCapacity"),

        mileage:
            numberValue("vehicleMileage"),

        engineCapacity:
            $("vehicleEngineCapacity")?.value.trim() || "",

        currency: CURRENCY,

        rates: {
            dailyRateMinor:
                numberValue("vehicleDailyPrice", 0),

            weeklyRateMinor:
                numberValue("vehicleWeeklyPrice", 0),

            monthlyRateMinor:
                numberValue("vehicleMonthlyPrice", 0)
        },

        hourlyPrice:
            numberValue("vehicleHourlyPrice"),

        securityDeposit:
            numberValue("vehicleSecurityDeposit"),

        features:
            getSelectedFeatures(),

        otherFeatures:
            $("vehicleOtherFeatures")?.value.trim() || "",

        images,

        availabilityStatus:
            $("vehicleStatus")?.value === "inactive"
                ? "unavailable"
                : (
                    $("vehicleStatus")?.value ||
                    "available"
                )
    };

    return payload;
}

/* =========================================================
   LOAD VEHICLE FOR EDITING
========================================================= */

async function loadExistingVehicle(vehicleId) {
    const result = await API().request(
        "/admin/vehicles?limit=50"
    );

    const data = normalizeResponse(result);

    const vehicles = normalizeArray(
        data?.vehicles || data?.items
    );

    const vehicle = vehicles.find(item =>
        String(item.vehicleId || item.id) ===
        String(vehicleId)
    );

    if (!vehicle) {
        throw new Error(
            "Vehicle not found in the administrative fleet list."
        );
    }

    existingVehicle = vehicle;

    populateForm(vehicle);

    await loadVehicleCategories(
        vehicle.categoryId || ""
    );

    const mainInput = $("vehicleMainImage");

    if (mainInput) {
        mainInput.required = false;
    }
}

/* =========================================================
   POPULATE FORM
========================================================= */

function populateForm(vehicle) {
    const rates = vehicle.rates || {};
    const capacity = vehicle.capacity || {};

    const fields = {
        vehicleId:
            vehicle.vehicleId || vehicle.id,

        vehicleName:
            vehicle.displayName || vehicle.name,

        vehicleMake:
            vehicle.brand || vehicle.make,

        vehicleModel:
            vehicle.model,

        vehicleYear:
            vehicle.year,

        vehicleRegistration:
            vehicle.registrationNumber || vehicle.registration,

        vehicleCategory:
            vehicle.categoryId || vehicle.category,

        vehicleTransmission:
            vehicle.transmission,

        vehicleFuelType:
            vehicle.fuelType,

        vehicleSeats:
            vehicle.seats ?? capacity.passengers,

        vehicleDoors:
            vehicle.doors ?? capacity.doors,

        vehicleMileage:
            vehicle.mileage,

        vehicleEngineCapacity:
            vehicle.engineCapacity,

        vehicleLuggageCapacity:
            vehicle.luggageCapacity ?? capacity.luggage,

        vehicleHourlyPrice:
            rates.hourlyRateMinor ?? vehicle.hourlyPrice,

        vehicleDailyPrice:
            rates.dailyRateMinor ?? vehicle.dailyPrice,

        vehicleWeeklyPrice:
            rates.weeklyRateMinor ?? vehicle.weeklyPrice,

        vehicleMonthlyPrice:
            rates.monthlyRateMinor ?? vehicle.monthlyPrice,

        vehicleSecurityDeposit:
            vehicle.securityDeposit ?? vehicle.deposit,

        vehicleStatus:
            vehicle.availabilityStatus || vehicle.status,

        vehicleDescription:
            vehicle.description,

        vehicleOtherFeatures:
            vehicle.otherFeatures
    };

    Object.entries(fields).forEach(([id, value]) => {
        const element = $(id);

        if (
            element &&
            value !== undefined &&
            value !== null
        ) {
            element.value = value;
        }
    });

    existingImages = normalizeArray(
        vehicle.images
    ).map(image => ({
        ...image
    }));

    if (
        existingImages.length &&
        !existingImages.some(image => image.isPrimary)
    ) {
        existingImages[0].isPrimary = true;
    }

    const features = normalizeArray(
        vehicle.features
    );

    const featureMap = {
        vehicleHasAC: "airConditioning",
        vehicleHasGPS: "gps",
        vehicleHasBluetooth: "bluetooth",
        vehicleHasUSB: "usb"
    };

    Object.entries(featureMap).forEach(([id, value]) => {
        const checkbox = $(id);

        if (checkbox) {
            checkbox.checked = features.includes(value);
        }
    });

    const mainImage =
        existingImages.find(image => image.isPrimary) ||
        existingImages[0];

    if (mainImage) {
        const preview = $("vehicleMainImagePreview");
        const url = getImageUrl(mainImage);

        if (preview && url) {
            preview.src = url;
            preview.hidden = false;
        }
    }

    const gallery = existingImages.filter(
        image => image !== mainImage
    );

    gallery.slice(0, 4).forEach((image, index) => {
        const preview = $(
            `vehicleSubImagePreview${index + 1}`
        );

        const url = getImageUrl(image);

        if (preview && url) {
            preview.src = url;
            preview.hidden = false;
        }
    });
}

/* =========================================================
   SAVE VEHICLE
========================================================= */

async function saveVehicle(event) {
    event.preventDefault();

    if (submitting) return;

    hideAlert();

    const vehicleId = getVehicleId();
    const isEditing = Boolean(vehicleId);

    try {
        validateAdminAPI();

        validateVehicleForm(isEditing);

        setLoading(true);

        const status = $("vehicleImageUploadStatus");

        if (status) {
            status.textContent =
                "Preparing vehicle images...";
        }

        const images = await prepareVehicleImages(
            isEditing
        );

        if (status) {
            status.textContent =
                "Saving vehicle information...";
        }

        const payload = buildVehiclePayload(images);

        let result;

        if (isEditing) {
            result = await API().put(
                `/admin/vehicles/${encodeURIComponent(vehicleId)}`,
                payload
            );
        } else {
            result = await API().post(
                "/admin/vehicles",
                payload
            );
        }

        const saved = normalizeResponse(result);

        if (
            saved === null ||
            saved === undefined ||
            saved?.success === false
        ) {
            throw new Error(
                saved?.message ||
                "The backend did not confirm that the vehicle was saved."
            );
        }

        if (status) {
            status.textContent =
                "Vehicle saved successfully.";
        }

        showAlert(
            isEditing
                ? "Vehicle updated successfully."
                : "Vehicle created successfully.",
            "success"
        );

        window.setTimeout(() => {
            window.location.href = "vehicles.html";
        }, 1200);

    } catch (error) {
        console.error(
            "Vehicle save error:",
            error
        );

        showAlert(
            getErrorMessage(error),
            "error"
        );

        const status = $("vehicleImageUploadStatus");

        if (status) {
            status.textContent =
                "Vehicle was not confirmed as saved.";
        }

    } finally {
        setLoading(false);
    }
}

/* =========================================================
   INITIALIZATION
========================================================= */

async function initializeVehicleForm() {
    const form = $("vehicleForm");

    if (!form) return;

    try {
        validateAdminAPI();

        const vehicleId = getVehicleId();

        const title = $("vehicleFormTitle");
        const description = $("vehicleFormDescription");

        if (title) {
            title.textContent = vehicleId
                ? "Edit Vehicle"
                : "Add Vehicle";
        }

        if (description) {
            description.textContent = vehicleId
                ? "Review and update the vehicle information."
                : "Enter vehicle details, images and rental prices.";
        }

        previewImage(
            "vehicleMainImage",
            "vehicleMainImagePreview"
        );

        for (let i = 1; i <= 4; i++) {
            previewImage(
                `vehicleSubImage${i}`,
                `vehicleSubImagePreview${i}`
            );
        }

        $("backToVehiclesButton")?.addEventListener(
            "click",
            () => {
                window.location.href = "vehicles.html";
            }
        );

        $("cancelVehicleForm")?.addEventListener(
            "click",
            () => {
                window.location.href = "vehicles.html";
            }
        );

        setLoading(true);

        await loadVehicleCategories();

        if (vehicleId) {
            await loadExistingVehicle(vehicleId);
        }

        if (form.dataset.vehicleSubmitBound !== "true") {
            form.addEventListener(
                "submit",
                saveVehicle
            );

            form.dataset.vehicleSubmitBound = "true";
        }

    } catch (error) {
        console.error(
            "Vehicle form initialization error:",
            error
        );

        showAlert(
            getErrorMessage(error),
            "error"
        );

    } finally {
        setLoading(false);
    }
}

/* =========================================================
   EXPORTS
========================================================= */

export default initializeVehicleForm;

export {
    initializeVehicleForm
};
