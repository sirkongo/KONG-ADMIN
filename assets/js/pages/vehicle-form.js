
/* =========================================================
   SIR KONG RIDES — VEHICLE FORM
   File: assets/js/pages/vehicle-form.js

   Supports:
   - Loading vehicle categories
   - Uploading vehicle images
   - Creating vehicles
   - Updating existing vehicles
   - Displaying backend validation errors

   Existing HTML IDs and names are preserved.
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
    if (el) el.hidden = true;
}

function setLoading(value) {
    const loading = $("vehicleFormLoading");
    const button = $("saveVehicleButton");

    if (loading) loading.hidden = !value;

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
    return new URLSearchParams(window.location.search).get("id");
}

function numberValue(id, fallback = null) {
    const value = $(id)?.value?.trim();

    if (value === undefined || value === "") {
        return fallback;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
}

function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
}

/*
 * Supports common API response structures:
 * { data: {...} }
 * { success: true, data: {...} }
 * { data: { data: {...} } }
 */
function normalizeResponse(result) {
    let data = result;

    for (let i = 0; i < 3; i++) {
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
    const responseData = normalizeResponse(
        error?.response?.data || error?.data
    );

    if (typeof responseData === "string") {
        return responseData;
    }

    if (Array.isArray(responseData?.errors)) {
        return responseData.errors
            .map(item => item.message || item.msg || String(item))
            .join(". ");
    }

    return (
        responseData?.message ||
        responseData?.error ||
        error?.message ||
        "An unexpected error occurred while saving the vehicle."
    );
}

function getCategoryId(category) {
    return (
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
   API VALIDATION
========================================================= */

function validateAdminAPI() {
    const api = API();

    if (!api) {
        throw new Error(
            "AdminAPI is not available. Check that the admin API script loads before vehicle-form.js."
        );
    }

    const missing = [];

    if (typeof api.request !== "function") {
        missing.push("request");
    }

    if (typeof api.upload !== "function") {
        missing.push("upload");
    }

    if (typeof api.post !== "function") {
        missing.push("post");
    }

    if (typeof api.put !== "function") {
        missing.push("put");
    }

    if (missing.length) {
        throw new Error(
            `AdminAPI is missing these methods: ${missing.join(", ")}. Check your admin API utility file.`
        );
    }

    return api;
}

/* =========================================================
   CATEGORY LOADING
========================================================= */

async function loadVehicleCategories(selectedCategory = "") {
    const select = $("vehicleCategory");

    if (!select) return;

    const result = await API().request(
        "/vehicles/categories"
    );

    const data = normalizeResponse(result);

    categories = normalizeArray(
        data?.categories ||
        data?.items ||
        data?.vehicles ||
        data
    );

    select.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = "Select category";

    select.appendChild(placeholder);

    categories.forEach(category => {
        const id = getCategoryId(category);
        const name = getCategoryName(category);

        if (!id || !name) return;

        const option = document.createElement("option");

        option.value = id;
        option.textContent = name;

        select.appendChild(option);
    });

    if (
        selectedCategory &&
        !Array.from(select.options).some(
            option => option.value === String(selectedCategory)
        )
    ) {
        showAlert(
            "The existing vehicle category was not found in the available categories. Please check the category records.",
            "warning"
        );
    }

    select.value = selectedCategory
        ? String(selectedCategory)
        : "";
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
            showAlert("Please select a valid image.", "error");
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

    const url = getImageUrl(data?.image || data);

    if (!url || !/^https:\/\//i.test(url)) {
        throw new Error(
            `Image upload failed for ${file.name}. The server did not return a valid HTTPS image URL.`
        );
    }

    return {
        url,
        alt: file.name || "Vehicle image",
        isPrimary: false
    };
}

/* =========================================================
   UPLOAD ALL VEHICLE IMAGES
========================================================= */

async function prepareVehicleImages(isEditing) {
    const mainFile = $("vehicleMainImage")?.files?.[0];

    if (!isEditing && !mainFile) {
        throw new Error(
            "Please select a main vehicle image."
        );
    }

    let images = existingImages.map((image, index) => ({
        ...image,
        isPrimary: Boolean(
            image.isPrimary || (index === 0 && !existingImages.some(item => item.isPrimary))
        )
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
        "vehicleDailyPrice",
        "vehicleDescription"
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

    const dailyPrice = numberValue("vehicleDailyPrice");

    if (
        dailyPrice === null ||
        !Number.isInteger(dailyPrice) ||
        dailyPrice < 0
    ) {
        throw new Error(
            "Please enter a valid daily rental price."
        );
    }

    const optionalNumericFields = [
        "vehicleHourlyPrice",
        "vehicleWeeklyPrice",
        "vehicleMonthlyPrice",
        "vehicleSecurityDeposit",
        "vehicleMileage",
        "vehicleDoors",
        "vehicleLuggageCapacity"
    ];

    optionalNumericFields.forEach(id => {
        const field = $(id);

        if (!field || !field.value.trim()) return;

        const value = Number(field.value);

        if (!Number.isSafeInteger(value) || value < 0) {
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
    const hourlyPrice = numberValue("vehicleHourlyPrice");
    const securityDeposit = numberValue("vehicleSecurityDeposit");
    const mileage = numberValue("vehicleMileage");

    const payload = {
        name: $("vehicleName").value.trim(),

        make: $("vehicleMake").value.trim(),

        model: $("vehicleModel").value.trim(),

        year: numberValue("vehicleYear"),

        categoryId: $("vehicleCategory").value,

        description: $("vehicleDescription").value.trim(),

        registrationNumber:
            $("vehicleRegistration").value.trim(),

        transmission: $("vehicleTransmission").value,

        fuelType: $("vehicleFuelType").value,

        seats: numberValue("vehicleSeats"),

        doors: numberValue("vehicleDoors"),

        luggageCapacity:
            numberValue("vehicleLuggageCapacity"),

        mileage,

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

        hourlyPrice,

        securityDeposit,

        features: getSelectedFeatures(),

        otherFeatures:
            $("vehicleOtherFeatures")?.value.trim() || "",

        images,

        availabilityStatus:
            $("vehicleStatus")?.value === "inactive"
                ? "unavailable"
                : ($("vehicleStatus")?.value || "available")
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
        String(item.vehicleId || item.id) === String(vehicleId)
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

    existingImages = normalizeArray(vehicle.images).map(
        (image, index) => ({
            ...image,
            isPrimary: Boolean(
                image.isPrimary ||
                (index === 0 && !vehicle.images.some(item => item.isPrimary))
            )
        })
    );

    const features = normalizeArray(vehicle.features);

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

        const images = await prepareVehicleImages(isEditing);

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
            !saved ||
            (typeof saved === "object" &&
             saved.success === false)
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

        const saveButton = $("saveVehicleButton");

        if (saveButton) {
            saveButton.textContent = "Saved Successfully";
        }

        window.setTimeout(() => {
            window.location.href = "vehicles.html";
        }, 1200);

    } catch (error) {
        console.error(
            "SIR KONG RIDES vehicle save error:",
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

        /*
         * Prevent duplicate submit listeners if this module
         * is initialized more than once.
         */
        if (form.dataset.vehicleSubmitBound !== "true") {
            form.addEventListener("submit", saveVehicle);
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

export default initializeVehicleForm;
export { initializeVehicleForm };
