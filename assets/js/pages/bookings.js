
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("bookingsAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function setLoading(value) {
    const el = $("bookingsLoading");
    if (el) el.hidden = !value;
}

async function initializeBookings() {
    const API = window.AdminAPI;

    if (!API?.request) {
        showAlert("Admin API client is unavailable.", "error");
        return;
    }

    let currentPage = 1;

    async function loadBookings() {
        setLoading(true);

        try {
            const params = new URLSearchParams({
                page: String(currentPage),
                limit: "25"
            });

            const search = $("bookingSearch")?.value.trim();
            const status = $("bookingStatusFilter")?.value;
            const start = $("bookingStartDate")?.value;
            const end = $("bookingEndDate")?.value;

            if (search) params.set("search", search);
            if (status) params.set("status", status);
            if (start) params.set("startDate", start);
            if (end) params.set("endDate", end);

            const result = await API.request(
                `/admin/bookings?${params.toString()}`
            );

            const data = result?.data;

            const rows = Array.isArray(data)
                ? data
                : data?.items || data?.bookings || [];

            renderBookings(rows);

            const count = $("bookingResultsCount");
            if (count) count.textContent = `${rows.length} bookings`;

            renderPagination(result?.meta || data?.meta || {});
        } catch (error) {
            showAlert(
                error.message || "Unable to load bookings.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    }

    function renderBookings(rows) {
        const body = $("bookingsTableBody");
        const empty = $("bookingsEmpty");

        if (!body) return;

        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.forEach((booking) => {
            const tr = document.createElement("tr");

            const reference =
                booking.reference ||
                booking.bookingReference ||
                booking.id ||
                booking.bookingId;

            const values = [
                reference,
                booking.customerName || booking.customer?.name || booking.customer?.fullName || "Name unavailable",
                booking.vehicleName || booking.vehicle?.name || "—",
                booking.pickupDate || booking.startDate || "—",
                booking.returnDate || booking.endDate || "—",
                booking.status || "—"
            ];

            values.forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value ?? "—");
                tr.appendChild(td);
            });

            const actionCell = document.createElement("td");
            const view = document.createElement("button");

            view.type = "button";
            view.textContent = "View details";

            view.addEventListener("click", () => {
                const id = booking.id || booking.bookingId;

                if (!id) {
                    showAlert("This booking has no usable identifier.", "error");
                    return;
                }

                window.location.href =
                    `booking-details.html?id=${encodeURIComponent(id)}`;
            });

            actionCell.appendChild(view);
            tr.appendChild(actionCell);
            body.appendChild(tr);
        });
    }

    function renderPagination(meta) {
        const container = $("bookingsPagination");
        if (!container) return;

        container.replaceChildren();

        const next = meta?.nextCursor;
        const previous = meta?.previousCursor;

        if (previous) {
            const button = document.createElement("button");
            button.textContent = "Previous";
            button.addEventListener("click", () => {
                currentPage = Math.max(1, currentPage - 1);
                loadBookings();
            });
            container.appendChild(button);
        }

        if (next || currentPage > 1) {
            const button = document.createElement("button");
            button.textContent = "Next";
            button.disabled = !next;
            button.addEventListener("click", () => {
                currentPage++;
                loadBookings();
            });
            container.appendChild(button);
        }
    }

    $("applyBookingFilters")?.addEventListener("click", () => {
        currentPage = 1;
        loadBookings();
    });

    $("resetBookingFilters")?.addEventListener("click", () => {
        ["bookingSearch", "bookingStatusFilter",
            "bookingStartDate", "bookingEndDate"].forEach((id) => {
            if ($(id)) $(id).value = "";
        });

        currentPage = 1;
        loadBookings();
    });

    await loadBookings();
}

export default initializeBookings;
export { initializeBookings };
