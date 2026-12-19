/* ==========================================================
   SIR KONG RIDES — ADMIN CUSTOMER DETAILS
   GET   /admin/customers/:uid
   PATCH /admin/customers/:uid/status
   Preserves all existing HTML IDs.
========================================================== */

const $ = (id) => document.getElementById(id);
let customerUid = null;
let initialized = false;

function alertDetails(message, type = "info") {
    const el = $("customerDetailsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function clearAlert() {
    const el = $("customerDetailsAlert");
    if (el) { el.textContent = ""; el.hidden = true; }
}

function setLoading(loading) {
    const el = $("customerDetailsLoading");
    if (el) el.hidden = !loading;
    ["suspendCustomerButton", "reactivateCustomerButton"].forEach(id => {
        if ($(id)) $(id).disabled = loading;
    });
}

function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
}

function date(value) {
    if (!value) return "—";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "—";
    return new Intl.DateTimeFormat("en-UG", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    }).format(parsed);
}

function statusLabel(value) {
    return String(value || "unknown").replace(/[_-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function money(amountMinor, currency = "UGX") {
    if (amountMinor === null || amountMinor === undefined || amountMinor === "") return "—";
    const amount = Number(amountMinor);
    if (!Number.isFinite(amount)) return "—";
    try {
        return new Intl.NumberFormat("en-UG", {
            style: "currency", currency, maximumFractionDigits: 0
        }).format(amount / 100);
    } catch {
        return `${currency} ${Math.round(amount / 100).toLocaleString("en-UG")}`;
    }
}

function addCell(row, value) {
    const td = document.createElement("td");
    td.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
    row.appendChild(td);
}

function renderHistory(bodyId, emptyId, rows, columns, emptyMessage) {
    const body = $(bodyId);
    const empty = $(emptyId);
    if (!body) return;
    body.replaceChildren();
    if (!Array.isArray(rows) || rows.length === 0) {
        if (empty) { empty.hidden = false; empty.textContent = emptyMessage; }
        return;
    }
    if (empty) empty.hidden = true;
    rows.forEach(item => {
        const tr = document.createElement("tr");
        columns.forEach(getValue => addCell(tr, getValue(item)));
        body.appendChild(tr);
    });
}

function vehicleName(record) {
    const v = record.vehicleSnapshot || {};
    return v.displayName || [v.brand, v.model].filter(Boolean).join(" ") || record.vehicleName || record.vehicleId || "—";
}

function bookingAmount(booking) {
    const price = booking.priceSnapshot || {};
    return money(price.totalMinor ?? booking.totalAmountMinor, price.currency || "UGX");
}

function paymentDate(payment) {
    return payment.audit?.initiatedAt || payment.createdAt || payment.processedAt;
}

function renderCustomer(data) {
    const customer = data.customer || data;
    const profile = customer.profile || {};
    const verification = customer.verification || {};
    const identity = verification.identity || "not_submitted";
    const driving = verification.driving || "not_submitted";
    const combined = identity === "verified" && driving === "verified"
        ? "verified"
        : [identity, driving].some(v => ["pending", "under_review"].includes(v))
            ? "pending"
            : [identity, driving].some(v => v === "rejected") ? "rejected" : "not_submitted";

    setText("customerReference", `Customer ID: ${customer.uid || customerUid}`);
    setText("customerFirstName", profile.firstName);
    setText("customerLastName", profile.lastName);
    setText("customerEmail", customer.email);
    setText("customerPhone", profile.phone);
    setText("customerCountry", profile.country);
    setText("customerCreatedAt", date(customer.createdAt));
    setText("customerAccountStatus", statusLabel(customer.status));
    setText("customerVerificationStatus", statusLabel(combined));

    const image = $("customerProfileImage");
    if (image) {
        const photo = profile.photoUrl;
        if (photo && /^https:\/\//i.test(photo)) {
            image.src = photo;
            image.hidden = false;
        } else {
            image.removeAttribute("src");
            image.hidden = true;
        }
    }

    const suspended = customer.status === "suspended";
    const role = window.AdminAuth?.getCurrentUser?.()?.role;
    const canManageAccount = ["administrator", "super_administrator"].includes(role);
    if ($("suspendCustomerButton")) $("suspendCustomerButton").hidden = suspended || !canManageAccount;
    if ($("reactivateCustomerButton")) $("reactivateCustomerButton").hidden = !suspended || !canManageAccount;
}

function renderHistories(data) {
    const bookings = Array.isArray(data.bookings) ? data.bookings : [];
    const rentals = Array.isArray(data.rentals) ? data.rentals : [];
    const payments = Array.isArray(data.payments) ? data.payments : [];

    renderHistory("customerBookingsBody", "customerBookingsEmpty", bookings, [
        b => b.bookingReference || b.bookingId,
        vehicleName,
        b => date(b.pickupAt || b.pickup?.scheduledAt),
        b => date(b.returnAt || b.return?.scheduledAt),
        bookingAmount,
        b => statusLabel(b.status)
    ], "No booking history available.");

    renderHistory("customerRentalsBody", "customerRentalsEmpty", rentals, [
        r => r.rentalId,
        vehicleName,
        r => date(r.pickupAt || r.pickup?.scheduledAt),
        r => date(r.returnAt || r.return?.scheduledAt),
        r => statusLabel(r.status)
    ], "No rental history available.");

    renderHistory("customerPaymentsBody", "customerPaymentsEmpty", payments, [
        p => p.providerReference || p.paymentId || p.id,
        p => p.bookingReference || p.bookingId,
        p => money(p.amountMinor, p.currency || "UGX"),
        p => date(paymentDate(p)),
        p => statusLabel(p.status)
    ], "No payment history available.");
}

async function loadCustomerDetails() {
    const api = window.AdminAPI;
    if (!api?.request) throw new Error("Admin API is not initialized.");
    setLoading(true);
    clearAlert();
    try {
        const response = await api.request(`/admin/customers/${encodeURIComponent(customerUid)}`);
        const data = response?.data || {};
        if (!data.customer && !data.uid) throw new Error("The customer record was not returned by the server.");
        renderCustomer(data);
        renderHistories(data);
    } finally {
        setLoading(false);
    }
}

async function updateAccountStatus(status) {
    const reason = $("customerAccountActionReason")?.value?.trim() || "";
    if (!reason) {
        alertDetails("Please enter a reason for this account action.", "warning");
        $("customerAccountActionReason")?.focus();
        return;
    }
    const action = status === "suspended" ? "suspend" : "reactivate";
    if (!window.confirm(`Are you sure you want to ${action} this customer account?`)) return;

    setLoading(true);
    clearAlert();
    try {
        const response = await window.AdminAPI.request(
            `/admin/customers/${encodeURIComponent(customerUid)}/status`,
            { method: "PATCH", body: { status, reason } }
        );
        const updated = response?.data;
        if (updated) renderCustomer({ customer: updated });
        $("customerAccountActionReason").value = "";
        alertDetails(status === "suspended" ? "Customer account suspended successfully." : "Customer account reactivated successfully.", "success");
    } catch (error) {
        console.error("Customer account update failed:", error);
        alertDetails(error.message || "Unable to update this customer account.", "error");
    } finally {
        setLoading(false);
    }
}

async function initializeCustomerDetails() {
    if (initialized) return;
    initialized = true;
    customerUid = new URLSearchParams(window.location.search).get("id");

    $("backToCustomersButton")?.addEventListener("click", event => {
        event.preventDefault();
        window.location.href = "customers.html";
    });
    $("suspendCustomerButton")?.addEventListener("click", () => updateAccountStatus("suspended"));
    $("reactivateCustomerButton")?.addEventListener("click", () => updateAccountStatus("active"));

    if (!customerUid) {
        alertDetails("A customer ID is required. Open this page from the Customers directory.", "error");
        return;
    }

    try {
        await loadCustomerDetails();
    } catch (error) {
        console.error("Customer details error:", error);
        alertDetails(error.message || "Unable to load customer details.", "error");
    }
}

export default initializeCustomerDetails;
export { initializeCustomerDetails };
