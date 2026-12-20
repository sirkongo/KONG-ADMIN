const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const element = $("destinationsAlert");
    if (!element) return;
    element.textContent = message;
    element.dataset.type = type;
    element.hidden = false;
}

function setLoading(value) {
    if ($("destinationsLoading")) $("destinationsLoading").hidden = !value;
    if ($("saveDestinationButton")) $("saveDestinationButton").disabled = value;
}

function getLocation(item) {
    if (item?.location && typeof item.location === "object") return item.location;
    return { address: typeof item?.location === "string" ? item.location : "" };
}

function getMetadata(item) {
    return item?.metadata && typeof item.metadata === "object" ? item.metadata : {};
}

function coordinate(value) {
    if (value === "" || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

async function initializeDestinations() {
    const API = window.AdminAPI;

    if (!API?.request) {
        showAlert("Admin API is unavailable.", "error");
        return;
    }

    let destinations = [];
    let locationMap = null;
    let locationMarker = null;
    let markerLayer = null;

    function getMapCoordinates() {
        return {
            latitude: coordinate($("destinationLatitude")?.value),
            longitude: coordinate($("destinationLongitude")?.value)
        };
    }

    function setCoordinateFields(latitude, longitude) {
        if ($("destinationLatitude")) $("destinationLatitude").value = latitude.toFixed(7);
        if ($("destinationLongitude")) $("destinationLongitude").value = longitude.toFixed(7);
        updateLocationMarker(latitude, longitude, true);
    }

    function updateLocationMarker(latitude, longitude, moveMap = false) {
        if (!locationMap || !window.L) return;

        const valid = Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 && latitude <= 90 &&
            longitude >= -180 && longitude <= 180;

        if (!valid) {
            if (locationMarker) {
                locationMap.removeLayer(locationMarker);
                locationMarker = null;
            }
            return;
        }

        const position = [latitude, longitude];

        if (!locationMarker) {
            locationMarker = window.L.marker(position, { draggable: true }).addTo(locationMap);
            locationMarker.on("dragend", () => {
                const point = locationMarker.getLatLng();
                if ($("destinationLatitude")) $("destinationLatitude").value = point.lat.toFixed(7);
                if ($("destinationLongitude")) $("destinationLongitude").value = point.lng.toFixed(7);
            });
        } else {
            locationMarker.setLatLng(position);
        }

        if (moveMap) locationMap.setView(position, Math.max(locationMap.getZoom(), 13));
    }

    function initializeLocationMap() {
        const element = $("destinationLocationMap");
        if (!element) return;

        if (!window.L) {
            element.textContent = "The map could not load. You can still enter latitude and longitude above.";
            return;
        }

        if (!locationMap) {
            locationMap = window.L.map(element, {
                scrollWheelZoom: true
            }).setView([0.3476, 32.5825], 7);

            window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
            }).addTo(locationMap);

            locationMap.on("click", (event) => {
                setCoordinateFields(event.latlng.lat, event.latlng.lng);
            });
        }

        const { latitude, longitude } = getMapCoordinates();
        if (latitude !== null && longitude !== null) {
            updateLocationMarker(latitude, longitude, true);
        } else {
            updateLocationMarker(NaN, NaN);
            locationMap.setView([0.3476, 32.5825], 7);
        }

        requestAnimationFrame(() => locationMap?.invalidateSize());
    }

    function closeForm() {
        const dialog = $("destinationFormDialog");
        if (!dialog) return;
        if (typeof dialog.close === "function" && dialog.open) dialog.close();
        dialog.hidden = true;
    }

    function openForm(item = null) {
        const form = $("destinationForm");
        form?.reset();

        const dialog = $("destinationFormDialog");
        if (dialog) {
            dialog.hidden = false;
            if (typeof dialog.showModal === "function" && !dialog.open) {
                dialog.showModal();
            }
        }

        const location = getLocation(item);
        const metadata = getMetadata(item);
        const image = typeof item?.image === "string"
            ? item.image
            : item?.image?.url || "";

        if ($("destinationFormTitle")) {
            $("destinationFormTitle").textContent = item ? "Edit Destination" : "Add Destination";
        }

        const fields = {
            destinationId: item?.id || item?.destinationId || "",
            destinationName: item?.name || "",
            destinationRegion: location.region || item?.region || "",
            destinationCountry: location.country || item?.country || "",
            destinationDescription: item?.description || "",
            destinationAddress: location.address || location.label || "",
            destinationLatitude: location.latitude ?? item?.latitude ?? "",
            destinationLongitude: location.longitude ?? item?.longitude ?? "",
            destinationImageUrl: image,
            destinationStatus: metadata.availabilityStatus || "active"
        };

        Object.entries(fields).forEach(([id, value]) => {
            if ($(id)) $(id).value = value;
        });

        if ($("destinationPickupSupported")) {
            $("destinationPickupSupported").checked = metadata.pickupSupported === true;
        }
        if ($("destinationDropoffSupported")) {
            $("destinationDropoffSupported").checked = metadata.dropoffSupported === true;
        }
        if ($("destinationPublished")) {
            $("destinationPublished").checked =
                (item?.status || item?.publicationStatus) === "published";
        }

        requestAnimationFrame(initializeLocationMap);
    }

    function renderDestinations() {
        const body = $("destinationsTableBody");
        const empty = $("destinationsEmpty");
        const count = $("destinationResultsCount");
        if (!body) return;

        const selectedStatus = $("destinationStatusFilter")?.value || "";
        const visible = destinations.filter((item) => {
            const availability = getMetadata(item).availabilityStatus || "active";
            return !selectedStatus || availability === selectedStatus;
        });

        body.replaceChildren();

        if (count) count.textContent = `${visible.length} destinations`;
        if (empty) empty.hidden = visible.length !== 0;

        visible.forEach((item) => {
            const location = getLocation(item);
            const metadata = getMetadata(item);
            const row = document.createElement("tr");
            const values = [
                item.name || "—",
                location.region || "—",
                location.country || "—",
                metadata.pickupSupported ? "Yes" : "No",
                metadata.dropoffSupported ? "Yes" : "No",
                (item.status || item.publicationStatus) === "published"
                ? "Published"
                : (item.status || item.publicationStatus) === "archived" ? "Archived" : "Draft"
            ];

            values.forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = String(value);
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "btn btn-secondary";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => openForm(item));
            actionCell.appendChild(editButton);
            row.appendChild(actionCell);
            body.appendChild(row);
        });
    }

    async function loadDestinations() {
        setLoading(true);

        try {
            const params = new URLSearchParams({ limit: "100" });
            const search = $("destinationSearch")?.value.trim();
            if (search) params.set("search", search);

            // Staff endpoint includes published, draft and archived records.
            const result = await API.request(`/admin/destinations?${params}`);
            const data = result?.data;
            destinations = Array.isArray(data?.items)
                ? data.items
                : Array.isArray(data) ? data : [];

            renderDestinations();
        } catch (error) {
            showAlert(error.message || "Unable to load destinations.", "error");
        } finally {
            setLoading(false);
        }
    }

    async function saveDestination(event) {
        event.preventDefault();

        const id = $("destinationId")?.value.trim();
        const latitude = coordinate($("destinationLatitude")?.value);
        const longitude = coordinate($("destinationLongitude")?.value);

        if ((latitude === null) !== (longitude === null)) {
            showAlert("Enter both latitude and longitude, or select a point on the map.", "warning");
            return;
        }

        if (latitude !== null && (latitude < -90 || latitude > 90)) {
            showAlert("Latitude must be between -90 and 90.", "warning");
            return;
        }
        if (longitude !== null && (longitude < -180 || longitude > 180)) {
            showAlert("Longitude must be between -180 and 180.", "warning");
            return;
        }

        const body = {
            name: $("destinationName")?.value.trim(),
            description: $("destinationDescription")?.value.trim() || "",
            image: $("destinationImageUrl")?.value.trim() || null,
            location: {
                region: $("destinationRegion")?.value.trim() || "",
                country: $("destinationCountry")?.value.trim() || "",
                address: $("destinationAddress")?.value.trim() || "",
                latitude,
                longitude
            },
            status: $("destinationPublished")?.checked ? "published" : "draft",
            metadata: {
                availabilityStatus: $("destinationStatus")?.value || "active",
                pickupSupported: $("destinationPickupSupported")?.checked || false,
                dropoffSupported: $("destinationDropoffSupported")?.checked || false
            }
        };

        if (!body.name || !body.location.region || !body.location.country) {
            showAlert("Destination name, region and country are required.", "warning");
            return;
        }

        try {
            await API.request(
                id
                    ? `/admin/destinations/${encodeURIComponent(id)}`
                    : "/admin/destinations",
                {
                    method: id ? "PATCH" : "POST",
                    body
                }
            );

            closeForm();
            await loadDestinations();
            showAlert("Destination saved successfully.", "success");
        } catch (error) {
            showAlert(error.message || "Unable to save destination.", "error");
        }
    }

    $("addDestinationButton")?.addEventListener("click", () => openForm());
    $("destinationForm")?.addEventListener("submit", saveDestination);
    $("cancelDestinationFormButton")?.addEventListener("click", closeForm);
    $("applyDestinationFilters")?.addEventListener("click", loadDestinations);

    $("resetDestinationFilters")?.addEventListener("click", () => {
        if ($("destinationSearch")) $("destinationSearch").value = "";
        if ($("destinationStatusFilter")) $("destinationStatusFilter").value = "";
        loadDestinations();
    });

    $("destinationStatusFilter")?.addEventListener("change", renderDestinations);

    $("destinationLatitude")?.addEventListener("change", () => {
        const { latitude, longitude } = getMapCoordinates();
        if (latitude !== null && longitude !== null) updateLocationMarker(latitude, longitude, true);
    });
    $("destinationLongitude")?.addEventListener("change", () => {
        const { latitude, longitude } = getMapCoordinates();
        if (latitude !== null && longitude !== null) updateLocationMarker(latitude, longitude, true);
    });

    await loadDestinations();
}

export default initializeDestinations;
export { initializeDestinations };
