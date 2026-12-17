/* =========================================================
   SIR KONG RIDES — ADMIN DASHBOARD
   File: assets/js/pages/dashboard.js
========================================================= */

const API = () => window.AdminAPI;
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("dashboardAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function hideAlert() {
    const el = $("dashboardAlert");
    if (el) el.hidden = true;
}

function setText(id, value) {
    const el = $(id);
    if (el) {
        el.textContent = value ?? "—";
    }
}

function setLoading(loading) {
    const el = $("dashboardLoading");
    if (el) el.hidden = !loading;
}

function clearRecentRecords() {
    const bookingsBody = $("recentBookingsBody");
    const paymentsBody = $("recentPaymentsBody");

    if (bookingsBody) bookingsBody.replaceChildren();
    if (paymentsBody) paymentsBody.replaceChildren();

    if ($("recentBookingsEmpty")) {
        $("recentBookingsEmpty").hidden = false;
    }

    if ($("recentPaymentsEmpty")) {
        $("recentPaymentsEmpty").hidden = false;
    }
}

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

    clearRecentRecords();
}

function renderDashboard(data) {
    if (!data || typeof data !== "object") {
        throw new Error("The backend returned invalid dashboard data.");
    }

    // Statistics supplied by admin-dashboard.service.js.
    setText("totalVehicles", data.vehicles);
    setText("totalBookings", data.bookings);
    setText("pendingBookings", data.pendingBookings);
    setText("totalCustomers", data.customers);

    // These detailed breakdowns are not currently supplied
    // by the backend dashboard endpoint.
    setText("availableVehicles", "—");
    setText("bookedVehicles", "—");
    setText("maintenanceVehicles", "—");

    setText("confirmedBookings", "—");
    setText("cancelledBookings", "—");

    setText("activeRentals", "—");
    setText("upcomingRentals", "—");
    setText("overdueRentals", "—");

    setText("grossRevenue", "—");
    setText("netRevenue", "—");
    setText("paidRevenue", "—");
    setText("outstandingBalance", "—");

    // The current overview endpoint returns aggregate counts,
    // not individual booking/payment records.
    clearRecentRecords();

    // Show available additional information without inventing values.
    const alertsList = $("dashboardAlertsList");
    const alertsEmpty = $("dashboardAlertsEmpty");

    if (alertsList) {
        alertsList.replaceChildren();

        const details = [
            `Staff accounts: ${Number(data.staff) || 0}`,
            `Total rentals: ${Number(data.rentals) || 0}`,
            `Reviews: ${Number(data.reviews) || 0}`,
            `Active promotions: ${Number(data.activePromotions) || 0}`
        ];

        details.forEach(message => {
            const item = document.createElement("p");
            item.textContent = message;
            alertsList.appendChild(item);
        });
    }

    if (alertsEmpty) alertsEmpty.hidden = true;

    const chart = $("revenueChart");

    if (chart) {
        chart.textContent =
            "Revenue trend data is not yet provided by the dashboard endpoint.";
    }
}

async function initializeDashboard() {
    async function loadDashboard() {
        setLoading(true);
        hideAlert();

        try {
            if (typeof API()?.request !== "function") {
                throw new Error("Admin API client is not initialized.");
            }

            const response = await API().request(
                "/admin/dashboard/overview"
            );

            // Backend sendSuccess() returns { success, message, data }.
            const dashboardData = response?.data;

            if (!dashboardData) {
                throw new Error(
                    "The backend did not return dashboard statistics."
                );
            }

            renderDashboard(dashboardData);

            showAlert(
                "Dashboard overview loaded successfully. Some detailed statistics are not yet available.",
                "info"
            );

        } catch (error) {
            console.error("Dashboard loading failed:", error);

            resetDashboard();

            showAlert(
                error.message || "Unable to load dashboard statistics.",
                "error"
            );

        } finally {
            setLoading(false);
        }
    }

    const refreshButton = $("refreshDashboardButton");

    if (refreshButton && refreshButton.dataset.initialized !== "true") {
        refreshButton.dataset.initialized = "true";
        refreshButton.addEventListener("click", loadDashboard);
    }

    await loadDashboard();
}

export default initializeDashboard;
export { initializeDashboard };
