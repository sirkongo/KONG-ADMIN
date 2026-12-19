
/* =========================================================
   SIR KONG RIDES — ADMIN DASHBOARD
   File: assets/js/pages/dashboard.js

   Features:
   - Dashboard overview statistics
   - Fleet availability breakdown
   - Booking status breakdown
   - Rental status breakdown
   - Financial calculations
   - Recent bookings and payments
   - Revenue trend chart
   - Date range filtering
   - Custom date filtering
   - Refresh functionality
   - Partial API failure handling

   IMPORTANT:
   Existing HTML IDs and AdminAPI interface preserved.
========================================================= */

const API = () => window.AdminAPI;
const $ = (id) => document.getElementById(id);

const MAX_PAGES = 5;
const PAGE_SIZE = 100;
const VEHICLE_PAGE_SIZE = 50;

let dashboardInitialized = false;
let activeLoadController = null;

/* =========================================================
   GENERAL HELPERS
========================================================= */

function showAlert(message, type = "info") {
    const element = $("dashboardAlert");

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
    element.hidden = false;
}

function hideAlert() {
    const element = $("dashboardAlert");

    if (element) {
        element.hidden = true;
        element.textContent = "";
    }
}

function setText(id, value) {
    const element = $(id);

    if (element) {
        element.textContent =
            value === null || value === undefined
                ? "—"
                : String(value);
    }
}

function setLoading(loading) {
    const element = $("dashboardLoading");

    if (element) {
        element.hidden = !loading;
    }

    const refreshButton = $("refreshDashboardButton");

    if (refreshButton) {
        refreshButton.disabled = loading;
        refreshButton.textContent = loading
            ? "Loading..."
            : "Refresh";
    }
}

function toNumber(value) {
    const number = Number(value);

    return Number.isFinite(number) ? number : 0;
}

function getObjectValues(value) {
    if (Array.isArray(value)) {
        return value;
    }

    if (value && typeof value === "object") {
        return Object.values(value);
    }

    return [];
}

function getDate(value) {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}

function formatDate(value) {
    const date = getDate(value);

    if (!date) return "—";

    return new Intl.DateTimeFormat("en-UG", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(date);
}

function formatMoney(amountMinor, currency = "UGX") {
    const amount = toNumber(amountMinor) / 100;

    try {
        return new Intl.NumberFormat("en-UG", {
            style: "currency",
            currency,
            maximumFractionDigits: 0
        }).format(amount);
    } catch {
        return `${currency} ${Math.round(amount).toLocaleString("en-UG")}`;
    }
}

function normalizeStatus(value) {
    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
}

function createElement(tag, text = "") {
    const element = document.createElement(tag);

    if (text !== "") {
        element.textContent = String(text);
    }

    return element;
}

function getBookingReference(booking) {
    return (
        booking.bookingReference ||
        booking.reference ||
        booking.bookingId ||
        "—"
    );
}

function getBookingCustomer(booking) {
    const details = booking.driverDetails || {};
    const customer = booking.customer || {};

    return (
        booking.customerName ||
        customer.name ||
        details.fullName ||
        details.name ||
        details.firstName ||
        booking.uid ||
        "—"
    );
}

function getBookingVehicle(booking) {
    const vehicle = booking.vehicleSnapshot || booking.vehicle || {};

    return (
        vehicle.displayName ||
        vehicle.name ||
        [vehicle.brand, vehicle.model].filter(Boolean).join(" ") ||
        booking.vehicleName ||
        booking.vehicleId ||
        "—"
    );
}

function getPaymentReference(payment) {
    return (
        payment.providerReference ||
        payment.paymentId ||
        payment.bookingId ||
        "—"
    );
}

function getPaymentDate(payment) {
    return (
        payment.audit?.initiatedAt ||
        payment.createdAt ||
        payment.audit?.completedAt ||
        null
    );
}

/* =========================================================
   DATE RANGE
========================================================= */

function getLocalDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getDateRange() {
    const range = $("dashboardDateRange")?.value || "30days";

    const now = new Date();

    let start = new Date(now);
    let end = new Date(now);

    end.setHours(23, 59, 59, 999);

    if (range === "today") {
        start.setHours(0, 0, 0, 0);
    }

    if (range === "7days") {
        start.setDate(start.getDate() - 6);
        start.setHours(0, 0, 0, 0);
    }

    if (range === "30days") {
        start.setDate(start.getDate() - 29);
        start.setHours(0, 0, 0, 0);
    }

    if (range === "90days") {
        start.setDate(start.getDate() - 89);
        start.setHours(0, 0, 0, 0);
    }

    if (range === "custom") {
        const startValue = $("dashboardStartDate")?.value;
        const endValue = $("dashboardEndDate")?.value;

        if (!startValue || !endValue) {
            throw new Error(
                "Please select both a start date and an end date."
            );
        }

        start = new Date(`${startValue}T00:00:00`);
        end = new Date(`${endValue}T23:59:59.999`);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
        ) {
            throw new Error("Please select valid dates.");
        }

        if (start > end) {
            throw new Error(
                "The start date cannot be later than the end date."
            );
        }
    }

    return { start, end, range };
}

function isInsideDateRange(value, range) {
    const date = getDate(value);

    if (!date) return false;

    return (
        date >= range.start &&
        date <= range.end
    );
}

function updateCustomDateVisibility() {
    const range = $("dashboardDateRange")?.value;

    const custom = range === "custom";

    const startInput = $("dashboardStartDate");
    const endInput = $("dashboardEndDate");

    if (startInput) {
        startInput.hidden = !custom;
    }

    if (endInput) {
        endInput.hidden = !custom;
    }
}

/* =========================================================
   API HELPERS
========================================================= */

async function requestEndpoint(path, params = {}) {
    const client = API();

    if (!client || typeof client.request !== "function") {
        throw new Error(
            "Admin API client is not initialized."
        );
    }

    const response = await client.request(path, {
        params
    });

    if (!response || response.success === false) {
        throw new Error(
            response?.message ||
            "The server returned an invalid response."
        );
    }

    return response.data;
}

/*
 * The backend uses cursor pagination.
 * This function retrieves multiple pages instead of
 * displaying only the first page of records.
 */

async function fetchCollection(
    endpoint,
    collectionName,
    pageSize = PAGE_SIZE
) {
    const records = [];
    let cursor = null;

    for (let page = 0; page < MAX_PAGES; page++) {
        const params = {
            limit: pageSize
        };

        if (cursor) {
            params.cursor = cursor;
        }

        const data = await requestEndpoint(
            endpoint,
            params
        );

        const rows = getObjectValues(
            data?.[collectionName]
        );

        records.push(...rows);

        const nextCursor = data?.nextCursor;

        if (!nextCursor || !rows.length) {
            break;
        }

        cursor = nextCursor;
    }

    return records;
}

/* =========================================================
   LOAD DASHBOARD DATA
========================================================= */

async function loadDashboardData() {
    const results = await Promise.allSettled([
        requestEndpoint("/admin/dashboard/overview"),

        fetchCollection(
            "/admin/vehicles",
            "vehicles",
            VEHICLE_PAGE_SIZE
        ),

        fetchCollection(
            "/admin/bookings",
            "bookings"
        ),

        fetchCollection(
            "/admin/rentals",
            "rentals"
        ),

        fetchCollection(
            "/admin/payments",
            "payments"
        )
    ]);

    const overview = results[0].status === "fulfilled"
        ? results[0].value
        : null;

    const vehicles = results[1].status === "fulfilled"
        ? results[1].value
        : [];

    const bookings = results[2].status === "fulfilled"
        ? results[2].value
        : [];

    const rentals = results[3].status === "fulfilled"
        ? results[3].value
        : [];

    const payments = results[4].status === "fulfilled"
        ? results[4].value
        : [];

    const failures = results.filter(
        result => result.status === "rejected"
    );

    if (!overview && failures.length === results.length) {
        throw new Error(
            "Unable to retrieve dashboard information. Please check your connection and administrator permissions."
        );
    }

    return {
        overview,
        vehicles,
        bookings,
        rentals,
        payments,
        failures
    };
}

/* =========================================================
   FLEET STATISTICS
========================================================= */

function renderFleetStatistics(vehicles, overview) {
    const totalVehicles = toNumber(
        overview?.vehicles
    );

    const available = vehicles.filter(vehicle =>
        normalizeStatus(vehicle.availabilityStatus) === "available"
    ).length;

    const booked = vehicles.filter(vehicle =>
        normalizeStatus(vehicle.availabilityStatus) === "reserved"
    ).length;

    const maintenance = vehicles.filter(vehicle =>
        normalizeStatus(vehicle.availabilityStatus) === "maintenance"
    ).length;

    setText(
        "totalVehicles",
        overview ? totalVehicles.toLocaleString("en-UG") : "—"
    );

    setText("availableVehicles", available);
    setText("bookedVehicles", booked);
    setText("maintenanceVehicles", maintenance);
}

/* =========================================================
   BOOKING STATISTICS
========================================================= */

function renderBookingStatistics(bookings, overview, range) {
    const filteredBookings = bookings.filter(booking =>
        isInsideDateRange(booking.createdAt, range)
    );

    const pending = filteredBookings.filter(booking =>
        ["pending", "awaiting_payment", "draft"].includes(
            normalizeStatus(booking.status)
        )
    ).length;

    const confirmed = filteredBookings.filter(booking =>
        normalizeStatus(booking.status) === "confirmed"
    ).length;

    const cancelled = filteredBookings.filter(booking =>
        ["cancelled", "rejected", "expired"].includes(
            normalizeStatus(booking.status)
        )
    ).length;

    setText("totalBookings", filteredBookings.length);
    setText("pendingBookings", pending);
    setText("confirmedBookings", confirmed);
    setText("cancelledBookings", cancelled);

    return filteredBookings;
}

/* =========================================================
   RENTAL STATISTICS
========================================================= */

function renderRentalStatistics(rentals, overview, range) {
    const filteredRentals = rentals.filter(rental =>
        isInsideDateRange(rental.createdAt, range)
    );

    const now = new Date();

    const active = filteredRentals.filter(rental =>
        normalizeStatus(rental.status) === "active"
    );

    const upcoming = filteredRentals.filter(rental => {
        const pickupDate = getDate(rental.pickupAt);

        return (
            normalizeStatus(rental.status) === "scheduled" &&
            pickupDate &&
            pickupDate > now
        );
    });

    const overdue = filteredRentals.filter(rental => {
        const returnDate = getDate(rental.returnAt);

        return (
            normalizeStatus(rental.status) === "active" &&
            returnDate &&
            returnDate < now
        );
    });

    setText("activeRentals", active.length);
    setText("upcomingRentals", upcoming.length);
    setText("overdueRentals", overdue.length);

    setText(
        "totalCustomers",
        overview
            ? toNumber(overview.customers).toLocaleString("en-UG")
            : "—"
    );
}

/* =========================================================
   FINANCIAL STATISTICS
========================================================= */

function getSuccessfulPaymentAmount(payment) {
    const status = normalizeStatus(payment.status);

    if (!["successful", "completed", "succeeded"].includes(status)) {
        return 0;
    }

    return toNumber(payment.amountMinor);
}

function getSuccessfulRefundAmount(payment) {
    const refunds = getObjectValues(payment.refunds);

    return refunds.reduce((total, refund) => {
        if (
            normalizeStatus(refund.status) === "successful" ||
            normalizeStatus(refund.status) === "completed"
        ) {
            return total + toNumber(refund.amountMinor);
        }

        return total;
    }, 0);
}

function renderFinancialStatistics(
    bookings,
    payments,
    range
) {
    const filteredBookings = bookings.filter(booking =>
        isInsideDateRange(booking.createdAt, range)
    );

    const filteredPayments = payments.filter(payment =>
        isInsideDateRange(getPaymentDate(payment), range)
    );

    const grossRevenue = filteredBookings.reduce(
        (total, booking) => {
            const amount =
                booking.priceSnapshot?.totalMinor ??
                booking.totalAmountMinor ??
                0;

            return total + toNumber(amount);
        },
        0
    );

    const paidRevenue = filteredPayments.reduce(
        (total, payment) => {
            return total + getSuccessfulPaymentAmount(payment);
        },
        0
    );

    const refundedRevenue = filteredPayments.reduce(
        (total, payment) => {
            return total + getSuccessfulRefundAmount(payment);
        },
        0
    );

    const netRevenue = paidRevenue - refundedRevenue;

    const outstandingBalance = Math.max(
        grossRevenue - paidRevenue,
        0
    );

    setText(
        "grossRevenue",
        formatMoney(grossRevenue)
    );

    setText(
        "netRevenue",
        formatMoney(netRevenue)
    );

    setText(
        "paidRevenue",
        formatMoney(paidRevenue)
    );

    setText(
        "outstandingBalance",
        formatMoney(outstandingBalance)
    );

    return {
        grossRevenue,
        netRevenue,
        paidRevenue,
        refundedRevenue,
        filteredPayments
    };
}

/* =========================================================
   RECENT BOOKINGS
========================================================= */

function renderRecentBookings(bookings, range) {
    const body = $("recentBookingsBody");
    const empty = $("recentBookingsEmpty");

    if (!body) return;

    body.replaceChildren();

    const rows = bookings
        .filter(booking =>
            isInsideDateRange(booking.createdAt, range)
        )
        .sort((a, b) => {
            return (
                (getDate(b.createdAt)?.getTime() || 0) -
                (getDate(a.createdAt)?.getTime() || 0)
            );
        })
        .slice(0, 10);

    if (!rows.length) {
        if (empty) empty.hidden = false;
        return;
    }

    if (empty) empty.hidden = true;

    rows.forEach(booking => {
        const row = createElement("tr");

        const reference = getBookingReference(booking);
        const customer = getBookingCustomer(booking);
        const vehicle = getBookingVehicle(booking);
        const date = formatDate(booking.createdAt);
        const status = booking.status || "—";

        [
            reference,
            customer,
            vehicle,
            date,
            status
        ].forEach(value => {
            const cell = createElement("td", value);
            row.appendChild(cell);
        });

        const actionCell = createElement("td");
        const link = createElement("a", "View");

        link.href =
            `booking-details.html?id=${encodeURIComponent(
                booking.bookingId || ""
            )}`;

        link.className = "btn btn-secondary";
        link.setAttribute(
            "aria-label",
            `View booking ${reference}`
        );

        actionCell.appendChild(link);
        row.appendChild(actionCell);

        body.appendChild(row);
    });
}

/* =========================================================
   RECENT PAYMENTS
========================================================= */

function renderRecentPayments(payments, range) {
    const body = $("recentPaymentsBody");
    const empty = $("recentPaymentsEmpty");

    if (!body) return;

    body.replaceChildren();

    const rows = payments
        .filter(payment =>
            isInsideDateRange(getPaymentDate(payment), range)
        )
        .sort((a, b) => {
            return (
                (getDate(getPaymentDate(b))?.getTime() || 0) -
                (getDate(getPaymentDate(a))?.getTime() || 0)
            );
        })
        .slice(0, 10);

    if (!rows.length) {
        if (empty) empty.hidden = false;
        return;
    }

    if (empty) empty.hidden = true;

    rows.forEach(payment => {
        const row = createElement("tr");

        const reference = getPaymentReference(payment);

        const customer =
            payment.customerName ||
            payment.customer?.name ||
            payment.uid ||
            "—";

        const amount = formatMoney(
            payment.amountMinor,
            payment.currency || "UGX"
        );

        const date = formatDate(
            getPaymentDate(payment)
        );

        const status = payment.status || "—";

        [
            reference,
            customer,
            amount,
            date,
            status
        ].forEach(value => {
            row.appendChild(
                createElement("td", value)
            );
        });

        body.appendChild(row);
    });
}

/* =========================================================
   REVENUE TREND CHART
========================================================= */

function renderRevenueChart(payments, range) {
    const chart = $("revenueChart");

    if (!chart) return;

    chart.replaceChildren();

    const filteredPayments = payments.filter(payment =>
        isInsideDateRange(getPaymentDate(payment), range) &&
        getSuccessfulPaymentAmount(payment) > 0
    );

    const days = [];

    const start = new Date(range.start);
    const end = new Date(range.end);

    const totalDays = Math.max(
        1,
        Math.ceil(
            (end.getTime() - start.getTime()) /
            86400000
        ) + 1
    );

    const bucketCount = Math.min(totalDays, 12);

    for (let index = 0; index < bucketCount; index++) {
        const bucketStart = new Date(start);

        bucketStart.setDate(
            start.getDate() +
            Math.floor(index * totalDays / bucketCount)
        );

        const bucketEnd = new Date(start);

        bucketEnd.setDate(
            start.getDate() +
            Math.floor((index + 1) * totalDays / bucketCount)
        );

        bucketEnd.setMilliseconds(
            bucketEnd.getMilliseconds() - 1
        );

        days.push({
            start: bucketStart,
            end: bucketEnd,
            amount: 0
        });
    }

    filteredPayments.forEach(payment => {
        const paymentDate = getDate(
            getPaymentDate(payment)
        );

        if (!paymentDate) return;

        const bucket = days.find(item =>
            paymentDate >= item.start &&
            paymentDate <= item.end
        );

        if (bucket) {
            bucket.amount += getSuccessfulPaymentAmount(payment);
        }
    });

    const maximum = Math.max(
        ...days.map(item => item.amount),
        0
    );

    if (!filteredPayments.length || maximum === 0) {
        chart.textContent =
            "No successful payment records are available for this date range.";

        return;
    }

    const wrapper = createElement("div");
    wrapper.className = "dashboard-revenue-chart";

    wrapper.style.display = "flex";
    wrapper.style.alignItems = "flex-end";
    wrapper.style.justifyContent = "space-around";
    wrapper.style.gap = "12px";
    wrapper.style.minHeight = "180px";
    wrapper.style.padding = "16px 8px";

    days.forEach(bucket => {
        const column = createElement("div");

        column.style.display = "flex";
        column.style.flexDirection = "column";
        column.style.alignItems = "center";
        column.style.justifyContent = "flex-end";
        column.style.flex = "1";
        column.style.minWidth = "0";
        column.style.height = "160px";
        column.style.gap = "6px";

        const amountLabel = createElement(
            "small",
            formatMoney(bucket.amount)
        );

        amountLabel.style.fontSize = "10px";
        amountLabel.style.textAlign = "center";

        const bar = createElement("div");

        const percentage = maximum > 0
            ? (bucket.amount / maximum) * 100
            : 0;

        bar.style.width = "100%";
        bar.style.maxWidth = "42px";
        bar.style.height = `${Math.max(percentage, 3)}%`;
        bar.style.minHeight = "3px";
        bar.style.backgroundColor = "var(--primary-color, #2563eb)";
        bar.style.borderRadius = "5px 5px 0 0";

        bar.title = formatMoney(bucket.amount);

        const label = createElement(
            "small",
            formatDate(bucket.start)
        );

        label.style.fontSize = "9px";
        label.style.textAlign = "center";
        label.style.whiteSpace = "nowrap";

        column.appendChild(amountLabel);
        column.appendChild(bar);
        column.appendChild(label);

        wrapper.appendChild(column);
    });

    chart.appendChild(wrapper);
}

/* =========================================================
   OPERATIONAL INFORMATION
========================================================= */

function renderOperationalInformation(overview, failures) {
    const list = $("dashboardAlertsList");
    const empty = $("dashboardAlertsEmpty");

    if (!list) return;

    list.replaceChildren();

    const messages = [];

    if (overview) {
        messages.push(
            `Staff accounts: ${toNumber(overview.staff)}`
        );

        messages.push(
            `Total rentals: ${toNumber(overview.rentals)}`
        );

        messages.push(
            `Customer reviews: ${toNumber(overview.reviews)}`
        );

        messages.push(
            `Active promotions: ${toNumber(overview.activePromotions)}`
        );

        messages.push(
            `Dashboard data window: ${
                overview.dataWindow || "Backend reporting window"
            }`
        );
    }

    if (failures.length) {
        messages.push(
            `${failures.length} dashboard data request(s) could not be completed. Some statistics may be unavailable.`
        );
    }

    if (!messages.length) {
        if (empty) empty.hidden = false;
        return;
    }

    if (empty) empty.hidden = true;

    messages.forEach(message => {
        const item = createElement("p", message);
        list.appendChild(item);
    });
}

/* =========================================================
   RESET DASHBOARD
========================================================= */

function resetDashboard() {
    const ids = [
        "totalVehicles",
        "availableVehicles",
        "bookedVehicles",
        "maintenanceVehicles",
        "totalBookings",
        "pendingBookings",
        "confirmedBookings",
        "cancelledBookings",
        "activeRentals",
        "upcomingRentals",
        "overdueRentals",
        "totalCustomers",
        "grossRevenue",
        "netRevenue",
        "paidRevenue",
        "outstandingBalance"
    ];

    ids.forEach(id => setText(id, "—"));

    $("recentBookingsBody")?.replaceChildren();
    $("recentPaymentsBody")?.replaceChildren();
    $("dashboardAlertsList")?.replaceChildren();

    const chart = $("revenueChart");

    if (chart) {
        chart.textContent = "Revenue information is unavailable.";
    }

    if ($("recentBookingsEmpty")) {
        $("recentBookingsEmpty").hidden = false;
    }

    if ($("recentPaymentsEmpty")) {
        $("recentPaymentsEmpty").hidden = false;
    }

    if ($("dashboardAlertsEmpty")) {
        $("dashboardAlertsEmpty").hidden = false;
    }
}

/* =========================================================
   RENDER COMPLETE DASHBOARD
========================================================= */

function renderDashboard(data, range) {
    const {
        overview,
        vehicles,
        bookings,
        rentals,
        payments,
        failures
    } = data;

    renderFleetStatistics(
        vehicles,
        overview
    );

    renderBookingStatistics(
        bookings,
        overview,
        range
    );

    renderRentalStatistics(
        rentals,
        overview,
        range
    );

    renderFinancialStatistics(
        bookings,
        payments,
        range
    );

    renderRecentBookings(
        bookings,
        range
    );

    renderRecentPayments(
        payments,
        range
    );

    renderRevenueChart(
        payments,
        range
    );

    renderOperationalInformation(
        overview,
        failures
    );
}

/* =========================================================
   MAIN DASHBOARD INITIALIZER
========================================================= */

async function initializeDashboard() {

    async function loadDashboard() {
        if (activeLoadController) {
            activeLoadController.abort();
        }

        activeLoadController = new AbortController();

        setLoading(true);
        hideAlert();

        try {
            const range = getDateRange();

            const data = await loadDashboardData();

            renderDashboard(data, range);

            if (data.failures.length) {
                showAlert(
                    "The dashboard loaded with some unavailable data. Check your administrator permissions and try refreshing.",
                    "warning"
                );
            } else {
                showAlert(
                    "Dashboard information loaded successfully.",
                    "success"
                );
            }

        } catch (error) {
            console.error(
                "SIR KONG RIDES dashboard error:",
                error
            );

            if (
                error.name !== "AbortError"
            ) {
                resetDashboard();

                showAlert(
                    error.message ||
                    "Unable to load dashboard information.",
                    "error"
                );
            }

        } finally {
            setLoading(false);
        }
    }

    /* Refresh button */

    const refreshButton = $("refreshDashboardButton");

    if (
        refreshButton &&
        refreshButton.dataset.initialized !== "true"
    ) {
        refreshButton.dataset.initialized = "true";

        refreshButton.addEventListener(
            "click",
            loadDashboard
        );
    }

    /* Date range selector */

    const dateRange = $("dashboardDateRange");

    if (
        dateRange &&
        dateRange.dataset.initialized !== "true"
    ) {
        dateRange.dataset.initialized = "true";

        dateRange.addEventListener("change", () => {
            updateCustomDateVisibility();

            if (dateRange.value !== "custom") {
                loadDashboard();
            }
        });
    }

    /* Custom start date */

    const startDate = $("dashboardStartDate");

    if (
        startDate &&
        startDate.dataset.initialized !== "true"
    ) {
        startDate.dataset.initialized = "true";

        startDate.addEventListener(
            "change",
            () => {
                if (
                    $("dashboardDateRange")?.value === "custom" &&
                    $("dashboardEndDate")?.value
                ) {
                    loadDashboard();
                }
            }
        );
    }

    /* Custom end date */

    const endDate = $("dashboardEndDate");

    if (
        endDate &&
        endDate.dataset.initialized !== "true"
    ) {
        endDate.dataset.initialized = "true";

        endDate.addEventListener(
            "change",
            () => {
                if (
                    $("dashboardDateRange")?.value === "custom" &&
                    $("dashboardStartDate")?.value
                ) {
                    loadDashboard();
                }
            }
        );
    }

    updateCustomDateVisibility();

    await loadDashboard();
}

/* =========================================================
   EXPORTS
========================================================= */

export default initializeDashboard;
export { initializeDashboard };
