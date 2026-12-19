
/* ==========================================================
   SIR KONG RIDES — ADMIN BOOKINGS
   File: assets/js/pages/bookings.js

   FIXES:
   - Correctly displays all 8 table columns.
   - Displays customer names instead of UIDs.
   - Displays vehicle names from vehicleSnapshot.
   - Displays pickup and return dates.
   - Displays total booking amount in UGX.
   - Correct booking references and statuses.
   - Cursor-based pagination.
   - Search and date filtering.
   - Preserves all existing HTML IDs.
========================================================== */

const $ = (id) => document.getElementById(id);

const PAGE_LIMIT = 25;

let cursorHistory = [];
let currentCursor = null;
let nextCursor = null;
let allCurrentBookings = [];
let bookingsInitialized = false;

/* ==========================================================
   ALERTS AND LOADING
========================================================== */

function showAlert(message, type = "info") {
    const el = $("bookingsAlert");

    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function hideAlert() {
    const el = $("bookingsAlert");

    if (!el) return;

    el.textContent = "";
    el.hidden = true;
}

function setLoading(value) {
    const el = $("bookingsLoading");

    if (el) {
        el.hidden = !value;
    }

    const applyButton = $("applyBookingFilters");

    if (applyButton) {
        applyButton.disabled = value;
    }

    const resetButton = $("resetBookingFilters");

    if (resetButton) {
        resetButton.disabled = value;
    }
}

/* ==========================================================
   DATA HELPERS
========================================================== */

function getBookingReference(booking) {
    return (
        booking.bookingReference ||
        booking.reference ||
        booking.bookingId ||
        booking.id ||
        "—"
    );
}

function getCustomerName(booking) {
    const customer = booking.customer || {};
    const profile = customer.profile || {};

    const fullName = [
        profile.firstName,
        profile.lastName
    ].filter(Boolean).join(" ").trim();

    return (
        booking.customerName ||
        customer.fullName ||
        customer.name ||
        fullName ||
        "Name unavailable"
    );
}

function getVehicleName(booking) {
    const vehicle = booking.vehicleSnapshot || {};
    const fallback = booking.vehicle || {};

    return (
        vehicle.displayName ||
        [
            vehicle.brand,
            vehicle.model
        ].filter(Boolean).join(" ") ||
        fallback.displayName ||
        fallback.name ||
        booking.vehicleName ||
        "Vehicle information unavailable"
    );
}

function getPickupDate(booking) {
    return (
        booking.pickupAt ||
        booking.pickup?.scheduledAt ||
        booking.pickupDate ||
        null
    );
}

function getReturnDate(booking) {
    return (
        booking.returnAt ||
        booking.return?.scheduledAt ||
        booking.returnDate ||
        null
    );
}

function getTotalAmount(booking) {
    return (
        booking.priceSnapshot?.totalMinor ??
        booking.totalAmountMinor ??
        booking.totalMinor ??
        booking.totalAmount ??
        null
    );
}

function getCurrency(booking) {
    return (
        booking.priceSnapshot?.currency ||
        booking.currency ||
        "UGX"
    );
}

function getBookingId(booking) {
    return (
        booking.bookingId ||
        booking.id ||
        ""
    );
}

function getBookingStatus(booking) {
    return booking.status || "unknown";
}

/* ==========================================================
   DATE FORMATTING
========================================================== */

function parseDate(value) {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date;
}

function formatDate(value) {
    const date = parseDate(value);

    if (!date) return "—";

    return new Intl.DateTimeFormat("en-UG", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(date);
}

function isWithinDateFilter(booking) {
    const start = $("bookingStartDate")?.value;
    const end = $("bookingEndDate")?.value;

    const bookingDate = parseDate(booking.createdAt);

    if (!bookingDate) {
        return !start && !end;
    }

    if (start) {
        const startDate = new Date(`${start}T00:00:00`);

        if (bookingDate < startDate) {
            return false;
        }
    }

    if (end) {
        const endDate = new Date(`${end}T23:59:59.999`);

        if (bookingDate > endDate) {
            return false;
        }
    }

    return true;
}

/* ==========================================================
   CURRENCY FORMATTING
========================================================== */

function formatAmount(amountMinor, currency = "UGX") {
    if (
        amountMinor === null ||
        amountMinor === undefined ||
        amountMinor === ""
    ) {
        return "—";
    }

    const amount = Number(amountMinor);

    if (!Number.isFinite(amount)) {
        return "—";
    }

    // Backend stores monetary amounts in minor units.
    const majorAmount = amount / 100;

    try {
        return new Intl.NumberFormat("en-UG", {
            style: "currency",
            currency,
            maximumFractionDigits: 0
        }).format(majorAmount);
    } catch {
        return `${currency} ${Math.round(majorAmount).toLocaleString("en-UG")}`;
    }
}

/* ==========================================================
   STATUS DISPLAY
========================================================== */

function formatStatus(status) {
    return String(status || "unknown")
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

/* ==========================================================
   TABLE CELL HELPER
========================================================== */

function createCell(value, className = "") {
    const td = document.createElement("td");

    td.textContent = value ?? "—";

    if (className) {
        td.className = className;
    }

    return td;
}

/* ==========================================================
   RENDER BOOKINGS
========================================================== */

function renderBookings(bookings) {
    const body = $("bookingsTableBody");
    const empty = $("bookingsEmpty");

    if (!body) return;

    body.replaceChildren();

    if (!bookings.length) {
        if (empty) {
            empty.hidden = false;
            empty.textContent = "No bookings found.";
        }

        updateResultsCount(0);
        return;
    }

    if (empty) {
        empty.hidden = true;
    }

    bookings.forEach(booking => {
        const tr = document.createElement("tr");

        const reference = getBookingReference(booking);
        const customerName = getCustomerName(booking);
        const vehicleName = getVehicleName(booking);

        const pickupDate = formatDate(
            getPickupDate(booking)
        );

        const returnDate = formatDate(
            getReturnDate(booking)
        );

        const amount = formatAmount(
            getTotalAmount(booking),
            getCurrency(booking)
        );

        const status = getBookingStatus(booking);

        /*
         * IMPORTANT:
         * The HTML contains exactly 8 columns.
         * Each row must also contain exactly 8 cells.
         */

        // 1. Booking ID
        tr.appendChild(
            createCell(reference, "booking-reference")
        );

        // 2. Customer
        tr.appendChild(
            createCell(customerName, "booking-customer")
        );

        // 3. Vehicle
        tr.appendChild(
            createCell(vehicleName, "booking-vehicle")
        );

        // 4. Pickup Date
        tr.appendChild(
            createCell(pickupDate, "booking-pickup-date")
        );

        // 5. Return Date
        tr.appendChild(
            createCell(returnDate, "booking-return-date")
        );

        // 6. Total Amount
        tr.appendChild(
            createCell(amount, "booking-total-amount")
        );

        // 7. Status
        const statusCell = createCell(
            formatStatus(status),
            `booking-status booking-status-${String(status).toLowerCase()}`
        );

        tr.appendChild(statusCell);

        // 8. Action
        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");

        viewButton.type = "button";
        viewButton.textContent = "View details";
        viewButton.className = "btn btn-secondary";

        viewButton.addEventListener("click", () => {
            const bookingId = getBookingId(booking);

            if (!bookingId) {
                showAlert(
                    "This booking does not have a valid booking ID.",
                    "error"
                );
                return;
            }

            window.location.href =
                `booking-details.html?id=${encodeURIComponent(bookingId)}`;
        });

        actionCell.appendChild(viewButton);
        tr.appendChild(actionCell);

        body.appendChild(tr);
    });

    updateResultsCount(bookings.length);
}

/* ==========================================================
   RESULTS COUNT
========================================================== */

function updateResultsCount(count) {
    const element = $("bookingResultsCount");

    if (!element) return;

    element.textContent =
        `${count} booking${count === 1 ? "" : "s"}`;
}

/* ==========================================================
   CLIENT-SIDE FILTERING
========================================================== */

function applyLocalFilters(bookings) {
    const search = (
        $("bookingSearch")?.value || ""
    ).trim().toLowerCase();

    const status = (
        $("bookingStatusFilter")?.value || ""
    ).toLowerCase();

    return bookings.filter(booking => {
        const searchableText = [
            getBookingReference(booking),
            getCustomerName(booking),
            getVehicleName(booking),
            booking.uid
        ].join(" ").toLowerCase();

        const matchesSearch =
            !search || searchableText.includes(search);

        const matchesStatus =
            !status ||
            String(booking.status || "").toLowerCase() === status;

        const matchesDate =
            isWithinDateFilter(booking);

        return (
            matchesSearch &&
            matchesStatus &&
            matchesDate
        );
    });
}

/* ==========================================================
   PAGINATION
========================================================== */

function renderPagination() {
    const container = $("bookingsPagination");

    if (!container) return;

    container.replaceChildren();

    const previousButton = document.createElement("button");

    previousButton.type = "button";
    previousButton.textContent = "Previous";
    previousButton.className = "btn btn-secondary";
    previousButton.disabled = cursorHistory.length === 0;

    previousButton.addEventListener("click", () => {
        if (!cursorHistory.length) return;

        currentCursor = cursorHistory.pop() || null;

        loadBookings();
    });

    container.appendChild(previousButton);

    const nextButton = document.createElement("button");

    nextButton.type = "button";
    nextButton.textContent = "Next";
    nextButton.className = "btn btn-secondary";
    nextButton.disabled = !nextCursor;

    nextButton.addEventListener("click", () => {
        if (!nextCursor) return;

        cursorHistory.push(currentCursor);
        currentCursor = nextCursor;

        loadBookings();
    });

    container.appendChild(nextButton);
}

/* ==========================================================
   LOAD BOOKINGS FROM BACKEND
========================================================== */

async function loadBookings() {
    const API = window.AdminAPI;

    if (!API?.request) {
        showAlert(
            "Admin API client is unavailable.",
            "error"
        );
        return;
    }

    setLoading(true);
    hideAlert();

    try {
        const params = new URLSearchParams();

        params.set("limit", String(PAGE_LIMIT));

        if (currentCursor) {
            params.set("cursor", currentCursor);
        }

        const status = $("bookingStatusFilter")?.value;

        if (status) {
            params.set("status", status);
        }

        const result = await API.request(
            `/admin/bookings?${params.toString()}`
        );

        if (!result || result.success === false) {
            throw new Error(
                result?.message || "Unable to retrieve bookings."
            );
        }

        const data = result.data || {};

        /*
         * Backend response:
         * {
         *   success: true,
         *   data: {
         *     bookings: [],
         *     nextCursor: null
         *   }
         * }
         */

        const bookings = Array.isArray(data.bookings)
            ? data.bookings
            : Array.isArray(data)
                ? data
                : [];

        nextCursor =
            data.nextCursor ||
            result.meta?.nextCursor ||
            null;

        allCurrentBookings = bookings;

        const filteredBookings = applyLocalFilters(
            allCurrentBookings
        );

        renderBookings(filteredBookings);
        renderPagination();

    } catch (error) {
        console.error(
            "Bookings loading error:",
            error
        );

        showAlert(
            error.message || "Unable to load bookings.",
            "error"
        );

        const body = $("bookingsTableBody");

        if (body) body.replaceChildren();

        updateResultsCount(0);

    } finally {
        setLoading(false);
    }
}

/* ==========================================================
   FILTER EVENTS
========================================================== */

function applyFilters() {
    cursorHistory = [];
    currentCursor = null;
    nextCursor = null;

    loadBookings();
}

function resetFilters() {
    const fields = [
        "bookingSearch",
        "bookingStatusFilter",
        "bookingStartDate",
        "bookingEndDate"
    ];

    fields.forEach(id => {
        const element = $(id);

        if (element) {
            element.value = "";
        }
    });

    cursorHistory = [];
    currentCursor = null;
    nextCursor = null;

    loadBookings();
}

/* ==========================================================
   INITIALIZE BOOKINGS PAGE
========================================================== */

async function initializeBookings() {
    if (bookingsInitialized) {
        return;
    }

    bookingsInitialized = true;

    $("applyBookingFilters")?.addEventListener(
        "click",
        applyFilters
    );

    $("resetBookingFilters")?.addEventListener(
        "click",
        resetFilters
    );

    /*
     * Search and date filters are applied locally
     * to the records currently loaded from the backend.
     */

    $("bookingSearch")?.addEventListener(
        "input",
        () => {
            renderBookings(
                applyLocalFilters(allCurrentBookings)
            );
        }
    );

    $("bookingStartDate")?.addEventListener(
        "change",
        () => {
            renderBookings(
                applyLocalFilters(allCurrentBookings)
            );
        }
    );

    $("bookingEndDate")?.addEventListener(
        "change",
        () => {
            renderBookings(
                applyLocalFilters(allCurrentBookings)
            );
        }
    );

    await loadBookings();
}

/* ==========================================================
   EXPORTS
========================================================== */

export default initializeBookings;
export { initializeBookings };
