
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("destinationsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function loading(value) {
    if ($("destinationsLoading")) {
        $("destinationsLoading").hidden = !value;
    }
}

async function initializeDestinations() {
    const API = window.AdminAPI;

    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    let destinations = [];

    async function loadDestinations() {
        loading(true);

        try {
            const params = new URLSearchParams({ limit: "50" });

            const search = $("destinationSearch")?.value.trim();

            if (search) params.set("search", search);

            // Public endpoint returns published destinations.
            const result = await API.request(
                `/destinations?${params}`
            );

            const data = result?.data;

            destinations = Array.isArray(data)
                ? data
                : data?.items || data?.destinations || [];

            renderDestinations();
        } catch (error) {
            alert(error.message || "Unable to load destinations.", "error");
        } finally {
            loading(false);
        }
    }

    function renderDestinations() {
        const body = $("destinationsTableBody");
        const empty = $("destinationsEmpty");
        const count = $("destinationResultsCount");

        if (!body) return;
        body.replaceChildren();

        if (count) count.textContent = `${destinations.length} destinations`;

        if (!destinations.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        destinations.forEach((item) => {
            const tr = document.createElement("tr");

            [
                item.name || "—",
                item.region || "—",
                item.country || "—",
                item.status || (item.published ? "published" : "—")
            ].forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            const action = document.createElement("td");
            const edit = document.createElement("button");

            edit.type = "button";
            edit.textContent = "Edit";

            edit.addEventListener("click", () => openForm(item));

            action.appendChild(edit);
            tr.appendChild(action);
            body.appendChild(tr);
        });
    }

    function openForm(item = null) {
        $("destinationForm")?.reset();

        if ($("destinationFormDialog")) {
            $("destinationFormDialog").hidden = false;
        }

        $("destinationFormTitle").textContent = item
            ? "Edit Destination"
            : "Add Destination";

        const fields = {
            destinationId: item?.id || item?.destinationId,
            destinationName: item?.name,
            destinationRegion: item?.region,
            destinationCountry: item?.country,
            destinationDescription: item?.description,
            destinationAddress: item?.address,
            destinationLatitude: item?.latitude,
            destinationLongitude: item?.longitude,
            destinationImageUrl: item?.imageUrl,
            destinationStatus: item?.status
        };

        Object.entries(fields).forEach(([id, value]) => {
            if ($(id) && value != null) $(id).value = value;
        });

        if ($("destinationPickupSupported")) {
            $("destinationPickupSupported").checked =
                Boolean(item?.pickupSupported);
        }

        if ($("destinationDropoffSupported")) {
            $("destinationDropoffSupported").checked =
                Boolean(item?.dropoffSupported);
        }

        if ($("destinationPublished")) {
            $("destinationPublished").checked =
                Boolean(item?.published);
        }
    }

    async function saveDestination(event) {
        event.preventDefault();

        const id = $("destinationId")?.value.trim();

        const body = {
            name: $("destinationName")?.value.trim(),
            region: $("destinationRegion")?.value.trim(),
            country: $("destinationCountry")?.value.trim(),
            description: $("destinationDescription")?.value.trim(),
            address: $("destinationAddress")?.value.trim(),
            latitude: $("destinationLatitude")?.value
                ? Number($("destinationLatitude").value)
                : null,
            longitude: $("destinationLongitude")?.value
                ? Number($("destinationLongitude").value)
                : null,
            pickupSupported: $("destinationPickupSupported")?.checked || false,
            dropoffSupported: $("destinationDropoffSupported")?.checked || false,
            imageUrl: $("destinationImageUrl")?.value.trim(),
            status: $("destinationStatus")?.value,
            published: $("destinationPublished")?.checked || false
        };

        if (!body.name || !body.country) {
            alert("Destination name and country are required.", "warning");
            return;
        }

        try {
            await API.request(
                id
                    ? `/destinations/${encodeURIComponent(id)}`
                    : "/destinations",
                {
                    method: id ? "PATCH" : "POST",
                    body
                }
            );

            alert("Destination saved successfully.", "success");

            if ($("destinationFormDialog")) {
                $("destinationFormDialog").hidden = true;
            }

            await loadDestinations();
        } catch (error) {
            alert(error.message || "Unable to save destination.", "error");
        }
    }

    $("addDestinationButton")?.addEventListener("click", () => openForm());

    $("destinationForm")?.addEventListener("submit", saveDestination);

    $("cancelDestinationFormButton")?.addEventListener("click", () => {
        if ($("destinationFormDialog")) {
            $("destinationFormDialog").hidden = true;
        }
    });

    $("applyDestinationFilters")?.addEventListener("click", loadDestinations);

    $("resetDestinationFilters")?.addEventListener("click", () => {
        if ($("destinationSearch")) $("destinationSearch").value = "";
        if ($("destinationStatusFilter")) {
            $("destinationStatusFilter").value = "";
        }
        loadDestinations();
    });

    await loadDestinations();
}

export default initializeDestinations;
export { initializeDestinations };
