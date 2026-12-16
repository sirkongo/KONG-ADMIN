
const API = () => window.AdminAPI;

const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("dashboardAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value ?? "—";
}

function setLoading(loading) {
    const el = $("dashboardLoading");
    if (el) el.hidden = !loading;
}

async function initializeDashboard() {
    const startDate = $("dashboardStartDate");
    const endDate = $("dashboardEndDate");

    async function loadDashboard() {
        setLoading(true);

        try {
            if (!API()?.request) {
                throw new Error("The admin API client is not initialized.");
            }

            // The current backend has no dedicated dashboard statistics
            // endpoint. Do not fabricate financial or operational totals.
            const [bookingsResult, paymentsResult, vehiclesResult] =
                await Promise.allSettled([
                    API().request("/admin/bookings?limit=10"),
                    API().request("/admin/payments?limit=10"),
                    API().request("/vehicles?limit=10")
                ]);

            const bookings = bookingsResult.status === "fulfilled"
                ? bookingsResult.value?.data
                : null;

            const payments = paymentsResult.status === "fulfilled"
                ? paymentsResult.value?.data
                : null;

            const vehicles = vehiclesResult.status === "fulfilled"
                ? vehiclesResult.value?.data
                : null;

            const bookingRows = Array.isArray(bookings)
                ? bookings
                : bookings?.items || bookings?.bookings || [];

            const paymentRows = Array.isArray(payments)
                ? payments
                : payments?.items || payments?.payments || [];

            const vehicleRows = Array.isArray(vehicles)
                ? vehicles
                : vehicles?.items || vehicles?.vehicles || [];

            renderRecentBookings(bookingRows);
            renderRecentPayments(paymentRows);

            if (bookingRows.length || paymentRows.length || vehicleRows.length) {
                showAlert(
                    "Showing available records. Complete dashboard statistics require a dedicated backend analytics endpoint.",
                    "warning"
                );
            } else {
                showAlert(
                    "No dashboard statistics are currently available from the backend.",
                    "warning"
                );
            }
        } catch (error) {
            showAlert(error.message || "Unable to load dashboard.", "error");
        } finally {
            setLoading(false);
        }
    }

    function renderRecentBookings(rows) {
        const body = $("recentBookingsBody");
        const empty = $("recentBookingsEmpty");

        if (!body) return;

        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.slice(0, 10).forEach((booking) => {
            const tr = document.createElement("tr");

            const values = [
                booking.reference || booking.bookingReference || booking.id,
                booking.customerName || booking.customer?.name || "—",
                booking.vehicleName || booking.vehicle?.name || "—",
                booking.status || "—",
                booking.createdAt || booking.created_at
            ];

            values.forEach((value, index) => {
                const td = document.createElement("td");

                td.textContent = index === 4 && value
                    ? new Date(value).toLocaleDateString()
                    : String(value ?? "—");

                tr.appendChild(td);
            });

            body.appendChild(tr);
        });
    }

    function renderRecentPayments(rows) {
        const body = $("recentPaymentsBody");
        const empty = $("recentPaymentsEmpty");

        if (!body) return;

        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.slice(0, 10).forEach((payment) => {
            const tr = document.createElement("tr");

            const values = [
                payment.reference || payment.id,
                payment.customerName || payment.customer?.name || "—",
                payment.amountFormatted ||
                    (payment.amountMinor != null
                        ? `${payment.currency || ""} ${(payment.amountMinor / 100).toFixed(2)}`
                        : "—"),
                payment.status || "—"
            ];

            values.forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value ?? "—");
                tr.appendChild(td);
            });

            body.appendChild(tr);
        });
    }

    $("refreshDashboardButton")?.addEventListener("click", loadDashboard);

    $("dashboardDateRange")?.addEventListener("change", loadDashboard);

    $("dashboardStartDate")?.addEventListener("change", loadDashboard);
    $("dashboardEndDate")?.addEventListener("change", loadDashboard);

    await loadDashboard();
}

export default initializeDashboard;
export { initializeDashboard };
