/* =========================================================
   SIR KONG RIDES — ADMIN BOOKINGS
   Uses the existing HTML IDs and the backend cursor API.
========================================================= */

const $ = (id) => document.getElementById(id);
const PAGE_SIZE = 25;

function showAlert(message, type = "info") {
    const element = $("bookingsAlert");
    if (!element) return;
    element.textContent = message;
    element.dataset.type = type;
    element.hidden = false;
}

function hideAlert() {
    const element = $("bookingsAlert");
    if (element) {
        element.hidden = true;
        element.textContent = "";
    }
}

function setLoading(value) {
    const element = $("bookingsLoading");
    if (element) element.hidden = !value;
    ["applyBookingFilters", "resetBookingFilters"].forEach((id) => {
        const button = $(id);
        if (button) button.disabled = value;
    });
}

function asDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
    const date = asDate(value);
    if (!date) return "—";
    return new Intl.DateTimeFormat("en-UG", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit"
    }).format(date);
}

function formatMoney(minor, currency = "UGX") {
    if (minor === null || minor === undefined || minor === "") return "—";
    const amount = Number(minor);
    if (!Number.isFinite(amount)) return "—";
    try {
        return new Intl.NumberFormat("en-UG", {
            style: "currency", currency, maximumFractionDigits: 0
        }).format(amount / 100);
    } catch {
        return `${currency} ${Math.round(amount / 100).toLocaleString("en-UG")}`;
    }
}

function customerName(booking) {
    const driver = booking.driverDetails || {};
    const full = [driver.firstName, driver.lastName].filter(Boolean).join(" ");
    return booking.customerName || booking.customer?.name || driver.fullName || full || booking.uid || "—";
}

function vehicleName(booking) {
    const vehicle = booking.vehicleSnapshot || {};
    return vehicle.displayName || [vehicle.brand, vehicle.model].filter(Boolean).join(" ") || booking.vehicleName || booking.vehicleId || "—";
}

function bookingAmount(booking) {
    const price = booking.priceSnapshot || {};
    return price.totalMinor ?? price.totalAmountMinor ?? booking.totalAmountMinor ?? null;
}

async function initializeBookings() {
    const API = window.AdminAPI;
    if (!API?.request) {
        showAlert("Admin API client is unavailable.", "error");
        return;
    }

    let cursorStack = [];
    let nextCursor = null;
    const unsupportedApprovedOption = $("bookingStatusFilter")?.querySelector('option[value="approved"]');
    if (unsupportedApprovedOption) unsupportedApprovedOption.remove();
    let loading = false;

    function buildParams(cursor = null) {
        const params = {
            limit: PAGE_SIZE
        };
        const status = $("bookingStatusFilter")?.value?.trim();
        const search = $("bookingSearch")?.value?.trim();
        const startDate = $("bookingStartDate")?.value;
        const endDate = $("bookingEndDate")?.value;

        if (status) params.status = status;
        if (search) params.search = search;
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
        if (cursor) params.cursor = cursor;
        return params;
    }

    async function loadBookings(cursor = null) {
        if (loading) return;
        loading = true;
        setLoading(true);
        hideAlert();

        try {
            const result = await API.request("/admin/bookings", {
                params: buildParams(cursor)
            });
            const data = result?.data;
            const rows = Array.isArray(data?.bookings) ? data.bookings : [];
            nextCursor = data?.nextCursor || null;
            renderBookings(rows);
            renderPagination();

            const count = $("bookingResultsCount");
            if (count) count.textContent = `${rows.length} bookings on this page`;

            if (data?.truncated) {
                showAlert("Some results were limited by the backend search window. Refine your filters to narrow the results.", "warning");
            }
        } catch (error) {
            console.error("Bookings loading error:", error);
            showAlert(error.message || "Unable to load bookings.", "error");
            renderBookings([]);
            renderPagination();
        } finally {
            loading = false;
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
            const row = document.createElement("tr");
            const reference = booking.bookingReference || booking.reference || booking.bookingId || "—";
            const pickup = booking.pickupAt || booking.pickup?.scheduledAt;
            const returned = booking.returnAt || booking.return?.scheduledAt;
            const status = booking.status || "—";
            const cells = [
                reference,
                customerName(booking),
                vehicleName(booking),
                formatDate(pickup),
                formatDate(returned),
                formatMoney(bookingAmount(booking), booking.currency || booking.priceSnapshot?.currency || "UGX"),
                status
            ];

            cells.forEach((value) => {
                const cell = document.createElement("td");
                cell.textContent = String(value ?? "—");
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");
            const view = document.createElement("a");
            const id = booking.bookingId;
            view.textContent = "View details";
            view.className = "btn btn-secondary";
            view.href = id
                ? `booking-details.html?id=${encodeURIComponent(id)}`
                : "#";
            if (!id) {
                view.setAttribute("aria-disabled", "true");
                view.addEventListener("click", (event) => {
                    event.preventDefault();
                    showAlert("This booking record has no bookingId.", "error");
                });
            }
            actionCell.appendChild(view);
            row.appendChild(actionCell);
            body.appendChild(row);
        });
    }

    function renderPagination() {
        const container = $("bookingsPagination");
        if (!container) return;
        container.replaceChildren();

        if (cursorStack.length) {
            const previous = document.createElement("button");
            previous.type = "button";
            previous.className = "btn btn-secondary";
            previous.textContent = "Previous";
            previous.addEventListener("click", async () => {
                const cursor = cursorStack.pop() || null;
                currentCursor = cursor;
                await loadBookings(cursor);
            });
            container.appendChild(previous);
        }

        if (nextCursor) {
            const next = document.createElement("button");
            next.type = "button";
            next.className = "btn btn-secondary";
            next.textContent = "Next";
            next.addEventListener("click", async () => {
                cursorStack.push(currentCursor);
                currentCursor = nextCursor;
                await loadBookings(currentCursor);
            });
            container.appendChild(next);
        }
    }

    let currentCursor = null;

    function resetPagination() {
        cursorStack = [];
        currentCursor = null;
        nextCursor = null;
    }

    $("applyBookingFilters")?.addEventListener("click", () => {
        const start = $("bookingStartDate")?.value;
        const end = $("bookingEndDate")?.value;
        if (start && end && start > end) {
            showAlert("The start date cannot be later than the end date.", "warning");
            return;
        }
        resetPagination();
        loadBookings();
    });

    $("resetBookingFilters")?.addEventListener("click", () => {
        ["bookingSearch", "bookingStatusFilter", "bookingStartDate", "bookingEndDate"].forEach((id) => {
            if ($(id)) $(id).value = "";
        });
        resetPagination();
        loadBookings();
    });

    // Search with Enter; keep the existing Apply Filters button too.
    $("bookingSearch")?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            resetPagination();
            loadBookings();
        }
    });

    await loadBookings();
}

export default initializeBookings;
export { initializeBookings };
