
/* =========================================================
   SIR KONG RIDES — VEHICLE FORM
   File: assets/js/pages/vehicle-form.js

   Preserves existing HTML IDs and API functions.
   Images are uploaded first and their public URLs are
   included in the vehicle record saved to Firebase.
========================================================= */

const $ = (id) => document.getElementById(id);
const API = () => window.AdminAPI;

const CURRENCY = "UGX";

let existingVehicle = null;
let existingImages = [];
let categories = [];
let submitting = false;

/* =========================================================
   ALERTS AND LOADING
========================================================= */

function showAlert(message, type = "info") {
    const el = $("vehicleFormAlert");
    if (!el) return;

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

function setImageStatus(message) {
    const status = $("vehicleImageUploadStatus");
    if (status) status.textContent = message || "";
}

/* =========================================================
   HELPERS
========================================================= */

function getVehicleId() {
    const hiddenId = $("vehicleId")?.value?.trim();

    return hiddenId ||
        new URLSearchParams(window.location.search).get("id");
}

function fieldValue(id) {
    return $(id)?.value?.trim() ?? "";
}

function optionalInteger(id, label) {
    const raw = fieldValue(id);

    if (raw === "") return null;

    const value = Number(raw);

    if (!Number.isSafeInteger(value) || value < 0) {
        throw new Error(
            `${label} must be a non-negative whole number.`
        );
    }

    return value;
}

function requiredInteger(id, label, minimum = 0) {
    const raw = fieldValue(id);

    if (raw === "") {
        throw new Error(`${label} is required.`);
    }

    const value = Number(raw);

    if (!Number.isSafeInteger(value) || value < minimum) {
        throw new Error(
            `${label} must be a whole number of at least ${minimum}.`
        );
    }

    return value;
}

function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
}

function isPlainObject(value) {
    return value !== null &&
        typeof value === "object" &&
        !Array.isArray(value);
}

/* =========================================================
   API RESPONSE HANDLING
========================================================= */

function normalizeResponse(result) {
    let data = result;

    for (let i = 0; i < 5; i++) {
        if (
            isPlainObject(data) &&
            Object.prototype.hasOwnProperty.call(data, "data")
        ) {
            data = data.data;
        } else {
            break;
        }
    }

    return data;
}

function formatValidationDetails(details) {
    if (!Array.isArray(details) || !details.length) {
        return "";
    }

    return details.map((item) => {
        const path = Array.isArray(item.path)
            ? item.path.join(".")
            : (item.field || item.path || "Field");

        return `${path}: ${item.message || "Invalid value."}`;
    }).join("; ");
}

function checkApiResponse(result) {
    if (
        isPlainObject(result) &&
        result.success === false
    ) {
        const error = new Error(
            result.error?.message ||
            result.message ||
            "The server rejected the request."
        );

        error.details =
            result.error?.details ||
            result.details ||
            [];

        error.code =
            result.error?.code ||
            result.code;

        throw error;
    }

    const data = normalizeResponse(result);

    if (
        isPlainObject(data) &&
        data.success === false
    ) {
        const error = new Error(
            data.error?.message ||
            data.message ||
            "The server rejected the request."
        );

        error.details =
            data.error?.details ||
            data.details ||
            [];

        error.code =
            data.error?.code ||
            data.code;

        throw error;
    }

    return data;
}

/* =========================================================
   CATEGORY HANDLING

   Uses the existing HTML category options.
   No backend category records are required.
========================================================= */

async function loadVehicleCategories(selectedCategory = "") {
    const select = $("vehicleCategory");

    if (!select) return [];

    categories = Array.from(select.options)
        .filter(option => option.value !== "")
        .map(option => ({
            categoryId: option.value,
            name: option.textContent.trim()
        }));

    if (selectedCategory) {
        const value = String(selectedCategory);

        let option = Array.from(select.options).find(
            item => item.value === value
        );

        if (!option) {
            option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            select.appendChild(option);
        }

        select.value = value;
    }

    return categories;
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

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            showAlert(
                "Choose a JPG, PNG or WEBP image.",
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

   Allowed purposes:
   public_vehicle_photos
   public_gallery_images

   The returned public URL is saved in Firebase.
========================================================= */

async function uploadVehicleImage(
    file,
    purpose,
    isPrimary = false
) {
    if (!file) return null;

    const formData = new FormData();

    formData.append("file", file);
    formData.append("purpose", purpose);

    const result = await API().upload(
        "/uploads/public-image",
        formData
    );

    const data = checkApiResponse(result);

    const imageData =
        data?.image ||
        data?.file ||
        data;

    const url =
        imageData?.url ||
        imageData?.imageUrl ||
        imageData?.publicUrl;

    if (
        typeof url !== "string" ||
        !/^https:\/\//i.test(url)
    ) {
        console.error(
            "Invalid image upload response:",
            result
        );

        throw new Error(
            `The upload for ${file.name} did not return a valid public image URL.`
        );
    }

    return {
        url,
        alt: file.name || "Vehicle image",
        isPrimary: Boolean(isPrimary)
    };
}

/* =========================================================
   NORMALIZE EXISTING IMAGES
========================================================= */

function normalizeExistingImages(images) {
    const normalized = normalizeArray(images)
        .filter(image =>
            isPlainObject(image) &&
            typeof image.url === "string" &&
            image.url.trim()
        )
        .map(image => ({
            url: image.url,
            alt: typeof image.alt === "string"
                ? image.alt
                : "Vehicle image",
            isPrimary: image.isPrimary === true
        }));

    if (
        normalized.length &&
        !normalized.some(image => image.isPrimary)
    ) {
        normalized[0].isPrimary = true;
    }

    let primarySeen = false;

    normalized.forEach(image => {
        if (image.isPrimary && !primarySeen) {
            primarySeen = true;
        } else if (image.isPrimary) {
            image.isPrimary = false;
        }
    });

    return normalized;
}

/* =========================================================
   UPLOAD ALL VEHICLE IMAGES
========================================================= */

async function prepareVehicleImages(isEditing) {
    const mainFile =
        $("vehicleMainImage")?.files?.[0] || null;

    if (!isEditing && !mainFile) {
        throw new Error(
            "Please select a main vehicle image."
        );
    }

    let images = [...existingImages];

    /*
     * Upload replacement main image.
     * The previous main image is retained in the gallery.
     */

    if (mainFile) {
        setImageStatus(
            "Uploading main vehicle image..."
        );

        const uploadedMain = await uploadVehicleImage(
            mainFile,
            "public_vehicle_photos",
            true
        );

        images = images.map(image => ({
            ...image,
            isPrimary: false
        }));

        images.unshift(uploadedMain);
    }

    /*
     * Upload additional gallery images.
     */

    for (let i = 1; i <= 4; i++) {
        const file = $(
            `vehicleSubImage${i}`
        )?.files?.[0];

        if (!file) continue;

        setImageStatus(
            `Uploading gallery image ${i} of 4...`
        );

        const uploaded = await uploadVehicleImage(
            file,
            "public_gallery_images",
            false
        );

        images.push(uploaded);
    }

    /*
     * Ensure there is exactly one primary image.
     */

    if (
        images.length &&
        !images.some(image => image.isPrimary)
    ) {
        images[0].isPrimary = true;
    }

    const primaryIndex = images.findIndex(
        image => image.isPrimary
    );

    if (primaryIndex > 0) {
        const [primary] = images.splice(primaryIndex, 1);
        images.unshift(primary);
    }

    return images;
}

/* =========================================================
   FEATURES
========================================================= */

function getSelectedFeatures() {
    const featureIds = [
        "vehicleHasAC",
        "vehicleHasGPS",
        "vehicleHasBluetooth",
        "vehicleHasUSB"
    ];

    return featureIds
        .filter(id => $(id)?.checked)
        .map(id => $(id).value);
}

/* =========================================================
   FORM VALIDATION
========================================================= */

function validateVehicleForm(isEditing) {
    const requiredFields = [
        ["vehicleName", "Vehicle name"],
        ["vehicleMake", "Vehicle make"],
        ["vehicleModel", "Vehicle model"],
        ["vehicleYear", "Vehicle year"],
        ["vehicleRegistration", "Registration number"],
        ["vehicleCategory", "Vehicle category"],
        ["vehicleTransmission", "Transmission"],
        ["vehicleFuelType", "Fuel type"],
        ["vehicleSeats", "Passenger capacity"],
        ["vehicleDailyPrice", "Daily rental price"],
        ["vehicleDescription", "Vehicle description"]
    ];

    for (const [id, label] of requiredFields) {
        const field = $(id);

        if (!field || !field.value.trim()) {
            field?.focus();
            throw new Error(`${label} is required.`);
        }
    }

    const year = requiredInteger(
        "vehicleYear",
        "Vehicle year",
        1886
    );

    if (year > new Date().getFullYear() + 1) {
        throw new Error("Please enter a valid vehicle year.");
    }

    requiredInteger(
        "vehicleSeats",
        "Passenger capacity",
        1
    );

    requiredInteger(
        "vehicleDailyPrice",
        "Daily rental price",
        0
    );

    /*
     * Validate optional numeric fields.
     */

    optionalInteger("vehicleDoors", "Number of doors");
    optionalInteger("vehicleMileage", "Mileage");
    optionalInteger("vehicleLuggageCapacity", "Luggage capacity");
    optionalInteger("vehicleHourlyPrice", "Hourly rental price");
    optionalInteger("vehicleWeeklyPrice", "Weekly rental price");
    optionalInteger("vehicleMonthlyPrice", "Monthly rental price");
    optionalInteger("vehicleSecurityDeposit", "Security deposit");

    if (
        !isEditing &&
        !$("vehicleMainImage")?.files?.length
    ) {
        throw new Error(
            "A main vehicle image is required."
        );
    }

    return true;
}

/* =========================================================
   BUILD COMPLETE VEHICLE PAYLOAD
========================================================= */

function buildVehiclePayload(images) {
    const payload = {
        name: fieldValue("vehicleName"),

        make: fieldValue("vehicleMake"),

        model: fieldValue("vehicleModel"),

        year: requiredInteger(
            "vehicleYear",
            "Vehicle year",
            1886
        ),

        categoryId: fieldValue("vehicleCategory"),

        description: fieldValue("vehicleDescription"),

        registrationNumber: fieldValue("vehicleRegistration"),

        transmission: fieldValue("vehicleTransmission"),

        fuelType: fieldValue("vehicleFuelType"),

        seats: requiredInteger(
            "vehicleSeats",
            "Passenger capacity",
            1
        ),

        doors: optionalInteger(
            "vehicleDoors",
            "Number of doors"
        ),

        mileage: optionalInteger(
            "vehicleMileage",
            "Mileage"
        ),

        engineCapacity: fieldValue(
            "vehicleEngineCapacity"
        ),

        luggageCapacity: optionalInteger(
            "vehicleLuggageCapacity",
            "Luggage capacity"
        ),

        currency: CURRENCY,

        rates: {
            dailyRateMinor: requiredInteger(
                "vehicleDailyPrice",
                "Daily rental price",
                0
            ),

            weeklyRateMinor:
                optionalInteger(
                    "vehicleWeeklyPrice",
                    "Weekly rental price"
                ) ?? 0,

            monthlyRateMinor:
                optionalInteger(
                    "vehicleMonthlyPrice",
                    "Monthly rental price"
                ) ?? 0
        },

        hourlyPrice: optionalInteger(
            "vehicleHourlyPrice",
            "Hourly rental price"
        ),

        securityDeposit: optionalInteger(
            "vehicleSecurityDeposit",
            "Security deposit"
        ),

        features: getSelectedFeatures(),

        otherFeatures: fieldValue(
            "vehicleOtherFeatures"
        ),

        images,

        availabilityStatus:
            fieldValue("vehicleStatus") === "inactive"
                ? "unavailable"
                : fieldValue("vehicleStatus")
    };

    /*
     * Only add an hourly rate to the canonical rates object
     * when the administrator entered an amount.
     */

    if (payload.hourlyPrice !== null) {
        payload.rates.hourlyRateMinor =
            payload.hourlyPrice;
    }

    return payload;
}

/* =========================================================
   LOAD VEHICLE FOR EDITING
========================================================= */

async function loadExistingVehicle(vehicleId) {
    const result = await API().request(
        "/admin/vehicles?limit=50"
    );

    const data = checkApiResponse(result);

    const vehicles =
        data?.vehicles ||
        data?.items ||
        data?.results ||
        [];

    if (!Array.isArray(vehicles)) {
        throw new Error(
            "The backend returned an invalid vehicle list."
        );
    }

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
        vehicle.categoryId ||
        vehicle.category ||
        ""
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

    const storedStatus =
        vehicle.availabilityStatus ??
        vehicle.status;

    const fields = {
        vehicleId:
            vehicle.vehicleId || vehicle.id || "",

        vehicleName:
            vehicle.displayName ?? vehicle.name ?? "",

        vehicleMake:
            vehicle.brand ?? vehicle.make ?? "",

        vehicleModel:
            vehicle.model ?? "",

        vehicleYear:
            vehicle.year ?? "",

        vehicleRegistration:
            vehicle.registrationNumber ??
            vehicle.registration ??
            "",

        vehicleCategory:
            vehicle.categoryId ??
            vehicle.category ??
            "",

        vehicleTransmission:
            vehicle.transmission ?? "",

        vehicleFuelType:
            vehicle.fuelType ?? "",

        vehicleSeats:
            vehicle.seats ??
            capacity.passengers ??
            "",

        vehicleDoors:
            vehicle.doors ??
            capacity.doors ??
            "",

        vehicleMileage:
            vehicle.mileage ?? "",

        vehicleEngineCapacity:
            vehicle.engineCapacity ?? "",

        vehicleLuggageCapacity:
            vehicle.luggageCapacity ??
            capacity.luggage ??
            "",

        vehicleHourlyPrice:
            rates.hourlyRateMinor ??
            vehicle.hourlyPrice ??
            "",

        vehicleDailyPrice:
            rates.dailyRateMinor ??
            vehicle.dailyPrice ??
            "",

        vehicleWeeklyPrice:
            rates.weeklyRateMinor ??
            vehicle.weeklyPrice ??
            "",

        vehicleMonthlyPrice:
            rates.monthlyRateMinor ??
            vehicle.monthlyPrice ??
            "",

        vehicleSecurityDeposit:
            vehicle.securityDeposit ??
            vehicle.deposit ??
            "",

        vehicleStatus:
            storedStatus === "unavailable"
                ? "inactive"
                : (storedStatus || "available"),

        vehicleDescription:
            vehicle.description ?? "",

        vehicleOtherFeatures:
            vehicle.otherFeatures ?? ""
    };

    Object.entries(fields).forEach(([id, value]) => {
        const element = $(id);

        if (
            element &&
            value !== undefined &&
            value !== null
        ) {
            element.value = String(value);
        }
    });

    /*
     * Restore uploaded image URLs.
     */

    existingImages = normalizeExistingImages(
        vehicle.images
    );

    /*
     * Restore standard features.
     */

    const selectedFeatures = new Set(
        normalizeArray(vehicle.features)
    );

    [
        "vehicleHasAC",
        "vehicleHasGPS",
        "vehicleHasBluetooth",
        "vehicleHasUSB"
    ].forEach(id => {
        const checkbox = $(id);

        if (checkbox) {
            checkbox.checked = selectedFeatures.has(
                checkbox.value
            );
        }
    });

    /*
     * Main image preview.
     */

    const mainImage =
        existingImages.find(image => image.isPrimary) ||
        existingImages[0];

    if (
        mainImage?.url &&
        $("vehicleMainImagePreview")
    ) {
        $("vehicleMainImagePreview").src =
            mainImage.url;

        $("vehicleMainImagePreview").hidden = false;
    }

    /*
     * Gallery previews.
     */

    const gallery = existingImages.filter(
        image => image !== mainImage
    );

    gallery.slice(0, 4).forEach((image, index) => {
        const preview = $(
            `vehicleSubImagePreview${index + 1}`
        );

        if (preview && image.url) {
            preview.src = image.url;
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
        validateVehicleForm(isEditing);

        const adminAPI = API();

        if (
            !adminAPI?.request ||
            !adminAPI?.upload ||
            !adminAPI?.post ||
            !adminAPI?.put
        ) {
            throw new Error(
                "Admin API is not initialized correctly."
            );
        }

        setLoading(true);

        setImageStatus(
            "Preparing vehicle images..."
        );

        /*
         * Upload selected files first.
         * The result contains public image URLs.
         */

        const images = await prepareVehicleImages(
            isEditing
        );

        /*
         * Build payload using uploaded image URLs.
         */

        const payload = buildVehiclePayload(images);

        setImageStatus(
            "Saving vehicle information..."
        );

        /*
         * CREATE:
         * POST /admin/vehicles
         *
         * UPDATE:
         * PUT /admin/vehicles/:vehicleId
         */

        const result = isEditing
            ? await adminAPI.put(
                `/admin/vehicles/${encodeURIComponent(vehicleId)}`,
                payload
            )
            : await adminAPI.post(
                "/admin/vehicles",
                payload
            );

        checkApiResponse(result);

        setImageStatus(
            "Vehicle saved successfully."
        );

        showAlert(
            isEditing
                ? "Vehicle updated successfully."
                : "Vehicle created successfully.",
            "success"
        );

        window.setTimeout(() => {
            window.location.href = "vehicles.html";
        }, 1000);

    } catch (error) {
        console.error(
            "Vehicle save error:",
            error
        );

        const details = formatValidationDetails(
            error.details
        );

        const message = details
            ? `${error.message || "Unable to save vehicle."} ${details}`
            : (
                error.message ||
                "Unable to save vehicle."
            );

        showAlert(message, "error");

        setImageStatus(
            "The vehicle was not confirmed as saved."
        );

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

    const adminAPI = API();

    if (
        !adminAPI?.request ||
        !adminAPI?.upload ||
        !adminAPI?.post ||
        !adminAPI?.put
    ) {
        showAlert(
            "Admin API is not initialized correctly.",
            "error"
        );

        return;
    }

    const vehicleId = getVehicleId();

    if ($("vehicleFormTitle")) {
        $("vehicleFormTitle").textContent = vehicleId
            ? "Edit Vehicle"
            : "Add Vehicle";
    }

    if ($("vehicleFormDescription")) {
        $("vehicleFormDescription").textContent =
            vehicleId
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

    form.addEventListener(
        "submit",
        saveVehicle
    );

    try {
        setLoading(true);

        await loadVehicleCategories();

        if (vehicleId) {
            await loadExistingVehicle(vehicleId);
        }

    } catch (error) {
        console.error(
            "Vehicle form initialization error:",
            error
        );

        showAlert(
            error.message ||
            "Unable to initialize vehicle form.",
            "error"
        );

    } finally {
        setLoading(false);
    }
}

export default initializeVehicleForm;
export { initializeVehicleForm };
