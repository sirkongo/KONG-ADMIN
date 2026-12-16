
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("vehicleFormAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function setLoading(value) {
    const el = $("vehicleFormLoading");
    if (el) el.hidden = !value;
}

function getVehicleId() {
    return new URLSearchParams(window.location.search).get("id");
}

function previewImage(inputId, previewId) {
    const input = $(inputId);
    const preview = $(previewId);

    if (!input || !preview) return;

    input.addEventListener("change", () => {
        const file = input.files?.[0];

        if (!file) {
            preview.removeAttribute("src");
            return;
        }

        if (!file.type.startsWith("image/")) {
            showAlert("Please select a valid image.", "error");
            input.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            preview.src = reader.result;
        };

        reader.readAsDataURL(file);
    });
}

async function initializeVehicleForm() {
    const form = $("vehicleForm");
    if (!form) return;

    const vehicleId = getVehicleId();

    $("vehicleFormTitle").textContent = vehicleId
        ? "Edit Vehicle"
        : "Add Vehicle";

    $("vehicleFormDescription").textContent = vehicleId
        ? "Review the vehicle details."
        : "Enter the vehicle information.";

    previewImage("vehicleMainImage", "vehicleMainImagePreview");

    for (let i = 1; i <= 4; i++) {
        previewImage(`vehicleSubImage${i}`, `vehicleSubImagePreview${i}`);
    }

    $("backToVehiclesButton")?.addEventListener("click", () => {
        window.location.href = "vehicles.html";
    });

    $("cancelVehicleForm")?.addEventListener("click", () => {
        window.location.href = "vehicles.html";
    });

    if (vehicleId) {
        try {
            setLoading(true);

            const result = await window.AdminAPI.request(
                `/vehicles/${encodeURIComponent(vehicleId)}`
            );

            const vehicle = result?.data;

            if (vehicle) populateForm(vehicle);
        } catch (error) {
            showAlert(error.message || "Unable to load vehicle.", "error");
        } finally {
            setLoading(false);
        }
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        showAlert(
            "Vehicle saving is currently unavailable. The backend's fleet-management routes must be mounted before this form can submit changes.",
            "warning"
        );
    });
}

function populateForm(vehicle) {
    const fields = {
        vehicleId: vehicle.id || vehicle.vehicleId,
        vehicleName: vehicle.displayName || vehicle.name,
        vehicleMake: vehicle.brand || vehicle.make,
        vehicleModel: vehicle.model,
        vehicleYear: vehicle.year,
        vehicleRegistration: vehicle.registrationNumber || vehicle.registration,
        vehicleCategory: vehicle.category,
        vehicleTransmission: vehicle.transmission,
        vehicleFuelType: vehicle.fuelType,
        vehicleSeats: vehicle.seats || vehicle.passengerCapacity,
        vehicleDoors: vehicle.doors,
        vehicleMileage: vehicle.mileage,
        vehicleEngineCapacity: vehicle.engineCapacity,
        vehicleLuggageCapacity: vehicle.luggageCapacity,
        vehicleHourlyPrice: vehicle.hourlyRate,
        vehicleDailyPrice: vehicle.dailyRate,
        vehicleWeeklyPrice: vehicle.weeklyRate,
        vehicleMonthlyPrice: vehicle.monthlyRate,
        vehicleSecurityDeposit: vehicle.securityDeposit,
        vehicleStatus: vehicle.availabilityStatus || vehicle.status,
        vehicleDescription: vehicle.description
    };

    Object.entries(fields).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element && value !== undefined && value !== null) {
            element.value = value;
        }
    });

    const features = vehicle.features || [];

    ["AC", "GPS", "Bluetooth", "USB"].forEach((feature) => {
        const checkbox = document.getElementById(
            `vehicleHas${feature}`
        );

        if (checkbox) {
            checkbox.checked = features.includes(feature);
        }
    });

    if (vehicle.images?.[0] && $("vehicleMainImagePreview")) {
        $("vehicleMainImagePreview").src = vehicle.images[0];
    }
}

export default initializeVehicleForm;
export { initializeVehicleForm };
