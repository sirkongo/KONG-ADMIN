
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("vehiclesAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function setLoading(value) {
    const el = $("vehiclesLoading");
    if (el) el.hidden = !value;
}

function escapeText(value) {
    return String(value ?? "");
}

async function initializeVehicles() {
    const API = window.AdminAPI;

    if (!API?.request) {
        showAlert("Admin API client is not initialized.", "error");
        return;
    }

    let vehicles = [];

    async function loadVehicles() {
        setLoading(true);

        try {
            const params = new URLSearchParams();

            const search = $("vehicleSearch")?.value.trim();
            const category = $("vehicleCategoryFilter")?.value;
            const status = $("vehicleStatusFilter")?.value;

            if (search) params.set("search", search);
            if (category) params.set("category", category);
            if (status) params.set("status", status);

            params.set("limit", "50");

            const result = await API.request(
                `/vehicles?${params.toString()}`
            );

            const data = result?.data;

            vehicles = Array.isArray(data)
                ? data
                : data?.items || data?.vehicles || [];

            renderVehicles();
        } catch (error) {
            showAlert(error.message || "Unable to retrieve vehicles.", "error");
        } finally {
            setLoading(false);
        }
    }

    function renderVehicles() {
        const body = $("vehiclesTableBody");
        const empty = $("vehiclesEmpty");
        const count = $("vehicleResultsCount");

        if (!body) return;

        body.replaceChildren();

        if (count) count.textContent = `${vehicles.length} vehicles`;

        if (!vehicles.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        vehicles.forEach((vehicle) => {
            const tr = document.createElement("tr");

            const cells = [
                vehicle.displayName || vehicle.name ||
                    `${vehicle.brand || vehicle.make || ""} ${vehicle.model || ""}`.trim(),
                vehicle.registrationNumber || vehicle.registration || "—",
                vehicle.category || "—",
                vehicle.availabilityStatus || vehicle.status || "—",
                vehicle.publicationStatus || "—"
            ];

            cells.forEach((value) => {
                const td = document.createElement("td");
                td.textContent = escapeText(value);
                tr.appendChild(td);
            });

            const actions = document.createElement("td");

            const viewButton = document.createElement("button");
            viewButton.type = "button";
            viewButton.textContent = "View";
            viewButton.addEventListener("click", () => {
                window.location.href =
                    `vehicle-form.html?id=${encodeURIComponent(vehicle.id || vehicle.vehicleId)}`;
            });

            actions.appendChild(viewButton);
            tr.appendChild(actions);

            body.appendChild(tr);
        });
    }

    $("vehicleSearch")?.addEventListener("input", debounce(loadVehicles, 350));

    $("vehicleCategoryFilter")?.addEventListener("change", loadVehicles);
    $("vehicleStatusFilter")?.addEventListener("change", loadVehicles);
    $("resetVehicleFilters")?.addEventListener("click", () => {
        $("vehicleSearch").value = "";
        $("vehicleCategoryFilter").value = "";
        $("vehicleStatusFilter").value = "";
        loadVehicles();
    });

    $("addVehicleButton")?.addEventListener("click", () => {
        window.location.href = "vehicle-form.html";
    });

    // The current backend only exposes public vehicle catalogue routes.
    // Fleet create/update/archive routes must be mounted before these
    // administrative operations can be enabled.
    $("confirmVehicleArchive")?.addEventListener("click", () => {
        showAlert(
            "Vehicle archiving is not yet available. The backend needs a protected fleet-management endpoint.",
            "warning"
        );
    });

    await loadVehicles();
}

function debounce(callback, delay) {
    let timer;

    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => callback(...args), delay);
    };
}

export default initializeVehicles;
export { initializeVehicles };
