/* =========================================================
   SIR KONG RIDES — VEHICLE FORM
   File: assets/js/pages/vehicle-form.js

   Uses:
   - Existing AdminAPI
   - Backend vehicle category endpoint
   - Backend public image upload endpoint
   - Protected administrative vehicle endpoints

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

/* =========================================================
   HELPERS
========================================================= */

function getVehicleId() {
    return new URLSearchParams(window.location.search).get("id");
}

function numberValue(id, fallback = null) {
    const value = $(id)?.value.trim();

    if (value === undefined || value === "") return fallback;

    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
}

/*
 * Unwraps common AdminAPI response formats.
 * Supports:
 * { data: {...} }
 * { success: true, data: {...} }
 * { data: { data: {...} } }
 */

function normalizeResponse(result) {
    let data = result;

    for (let i = 0; i < 5; i++) {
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

function checkApiResponse(result) {
    if (
        result &&
        typeof result === "object" &&
        result.success === false
    ) {
        throw new Error(
            result.message ||
            result.error ||
            "The server rejected the request."
        );
    }

    const data = normalizeResponse(result);

    if (
        data &&
        typeof data === "object" &&
        data.success === false
    ) {
        throw new Error(
            data.message ||
            data.error ||
            "The server rejected the request."
        );
    }

    return data;
}

function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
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

/* =========================================================
   CATEGORY RESPONSE HANDLING
========================================================= */

function extractCategories(result) {
    const data = checkApiResponse(result);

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
        data.vehicleCategories
    ];

    for (const value of possibleArrays) {
        if (Array.isArray(value)) {
            return value;
        }
    }

    /*
     * Support Firebase-style category objects:
     *
     * {
     *   categoryId1: { name: "SUV" },
     *   categoryId2: { name: "Sedan" }
     * }
     */

    const source =
        data.categories ||
        data.items ||
        data.records ||
        data;

    if (
        source &&
        typeof source === "object" &&
        !Array.isArray(source)
    ) {
        return Object.entries(source)
            .filter(([key, value]) => {
                return (
                    value &&
                    typeof value === "object" &&
                    !Array.isArray(value) &&
                    ![
                        "success",
                        "message",
                        "pagination",
                        "meta"
                    ].includes(key)
                );
            })
            .map(([key, value]) => ({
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
   CATEGORY LOADING
========================================================= */

async function loadVehicleCategories(selectedCategory = "") {
    const select = $("vehicleCategory");

    if (!select) return;

    try {
        const result = await API().request(
            "/vehicles/categories"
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

            if (!id || !name) return;

            const option = document.createElement("option");

            option.value = String(id);
            option.textContent = name;

            select.appendChild(option);
        });

        if (
            selectedCategory &&
            !Array.from(select.options).some(
                option =>
                    option.value === String(selectedCategory)
            )
        ) {
            showAlert(
                "The vehicle's existing category is not available in the published category list. Check the backend category records.",
                "warning"
            );
        }

        select.value = selectedCategory
            ? String(selectedCategory)
            : "";

    } catch (error) {
        console.error(
            "Vehicle categories loading error:",
            error
        );

        showAlert(
            error.message || "Unable to load vehicle categories.",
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
   POST /api/v1/uploads/public-image

   Multipart fields:
   file
   purpose

   Allowed purposes:
   public_vehicle_photos
   public_gallery_images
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

    const data = checkApiResponse(result);

    /*
     * Support the different common image response shapes.
     * A valid public URL is required.
     * uploadId is not required to save a vehicle image.
     */

    const imageData =
        data?.image ||
        data?.file ||
        data;

    const imageUrl =
        imageData?.url ||
        imageData?.imageUrl ||
        imageData?.publicUrl ||
        data?.url ||
        data?.imageUrl;

    if (!imageUrl) {
        console.error(
            "Image upload response:",
            result
        );

        throw new Error(
            "The image upload did not return a valid public image URL."
        );
    }

    return {
        url: imageUrl,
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

    let images = [...existingImages];

    if (mainFile) {
        const uploaded = await uploadVehicleImage(
            mainFile,
            "public_vehicle_photos"
        );

        uploaded.isPrimary = true;

        /*
         * Replace the previous primary image,
         * without accidentally removing gallery images.
         */

        images = images.filter(
            image => !image.isPrimary
        );

        images.unshift(uploaded);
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
        const mainImages = images.filter(
            image => image.isPrimary
        );

        const galleryImages = images.filter(
            image => !image.isPrimary
        );

        images = [
            ...mainImages,
            ...galleryImages,
            ...subImages
        ];
    }

    /*
     * Keep the primary image first.
     */

    const mainIndex = images.findIndex(
        image => image.isPrimary
    );

    if (mainIndex > 0) {
        const [main] = images.splice(mainIndex, 1);
        images.unshift(main);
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

        if (!field || !field.value.trim()) {
            field?.focus();

            throw new Error(
                `Please complete the ${
                    field?.labels?.[0]?.textContent?.trim() || id
                } field.`
            );
        }
    }

    if (
        !isEditing &&
        !$("vehicleMainImage")?.files?.length
    ) {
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

    if (dailyPrice < 0) {
        throw new Error(
            "Daily price cannot be negative."
        );
    }

    return true;
}

/* =========================================================
   BUILD VEHICLE PAYLOAD
========================================================= */

function buildVehiclePayload(images) {
    const hourlyPrice = numberValue("vehicleHourlyPrice");
    const securityDeposit = numberValue("vehicleSecurityDeposit");
    const mileage = numberValue("vehicleMileage");

    const engineCapacity =
        $("vehicleEngineCapacity")?.value.trim();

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

        engineCapacity,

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
            $("vehicleStatus").value === "inactive"
                ? "unavailable"
                : $("vehicleStatus").value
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
        vehicleId: vehicle.vehicleId || vehicle.id,

        vehicleName:
            vehicle.displayName || vehicle.name,

        vehicleMake:
            vehicle.brand || vehicle.make,

        vehicleModel: vehicle.model,

        vehicleYear: vehicle.year,

        vehicleRegistration:
            vehicle.registrationNumber || vehicle.registration,

        vehicleCategory:
            vehicle.categoryId || vehicle.category,

        vehicleTransmission: vehicle.transmission,

        vehicleFuelType: vehicle.fuelType,

        vehicleSeats:
            vehicle.seats || capacity.passengers,

        vehicleDoors:
            vehicle.doors || capacity.doors,

        vehicleMileage: vehicle.mileage,

        vehicleEngineCapacity: vehicle.engineCapacity,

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

        vehicleDescription: vehicle.description,

        vehicleOtherFeatures: vehicle.otherFeatures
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

    existingImages = normalizeArray(vehicle.images);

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

    const mainImage = existingImages.find(
        image => image.isPrimary
    ) || existingImages[0];

    if (
        mainImage?.url &&
        $("vehicleMainImagePreview")
    ) {
        $("vehicleMainImagePreview").src = mainImage.url;
        $("vehicleMainImagePreview").hidden = false;
    }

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
                "Admin API is missing a required request, upload, POST or PUT method."
            );
        }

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

        /*
         * Vehicle creation:
         * POST /api/v1/admin/vehicles
         *
         * Vehicle update:
         * PUT /api/v1/admin/vehicles/:vehicleId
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

        const saved = checkApiResponse(result);

        if (!saved) {
            throw new Error(
                "The backend did not return the saved vehicle."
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

        setTimeout(() => {
            window.location.href = "vehicles.html";
        }, 1200);

    } catch (error) {
        console.error(
            "Vehicle save error:",
            error
        );

        showAlert(
            error.message || "Unable to save vehicle.",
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

    if (
        !API()?.request ||
        !API()?.upload ||
        !API()?.post ||
        !API()?.put
    ) {
        showAlert(
            "Admin API is not initialized correctly or is missing a required method.",
            "error"
        );
        return;
    }

    const vehicleId = getVehicleId();

    $("vehicleFormTitle").textContent = vehicleId
        ? "Edit Vehicle"
        : "Add Vehicle";

    $("vehicleFormDescription").textContent = vehicleId
        ? "Review and update the vehicle information."
        : "Enter vehicle details, images and rental prices.";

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

    $("backToVehiclesButton")?.addEventListener("click", () => {
        window.location.href = "vehicles.html";
    });

    $("cancelVehicleForm")?.addEventListener("click", () => {
        window.location.href = "vehicles.html";
    });

    try {
        setLoading(true);

        await loadVehicleCategories();

        if (vehicleId) {
            await loadExistingVehicle(vehicleId);
        }

        form.addEventListener("submit", saveVehicle);

    } catch (error) {
        console.error(
            "Vehicle form initialization error:",
            error
        );

        showAlert(
            error.message || "Unable to initialize vehicle form.",
            "error"
        );

    } finally {
        setLoading(false);
    }
}

export default initializeVehicleForm;
export { initializeVehicleForm };
