/* ==========================================================
   SIR KONG RIDES — ADMIN CUSTOMER DIRECTORY
   Uses protected staff endpoints:
   GET /admin/customers
   Preserves all existing HTML IDs.
========================================================== */

const $ = (id) => document.getElementById(id);
const PAGE_LIMIT = 25;
let cursorStack = [];
let currentCursor = null;
let nextCursor = null;
let initialized = false;

function alertCustomer(message, type = "info") {
    const el = $("customersAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function clearAlert() {
    const el = $("customersAlert");
    if (el) { el.textContent = ""; el.hidden = true; }
}

function setLoading(loading) {
    const el = $("customersLoading");
    if (el) el.hidden = !loading;
    ["applyCustomerFilters", "resetCustomerFilters"].forEach(id => {
        if ($(id)) $(id).disabled = loading;
    });
}

function text(value, fallback = "—") {
    return value === null || value === undefined || String(value).trim() === ""
        ? fallback : String(value);
}

function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-UG", {
        day: "2-digit", month: "short", year: "numeric"
    }).format(date);
}

function customerName(customer) {
    const profile = customer.profile || {};
    return [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() || "Name unavailable";
}

function verificationStatus(customer) {
    const identity = customer.verification?.identity || "not_submitted";
    const driving = customer.verification?.driving || "not_submitted";
    const values = [identity, driving];
    if (values.every(value => value === "verified")) return "verified";
    if (values.some(value => ["pending", "under_review"].includes(value))) return "pending";
    if (values.some(value => value === "rejected")) return "rejected";
    return "not_submitted";
}

function pretty(value) {
    return text(value, "Unknown").replace(/[_-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function cell(row, value) {
    const td = document.createElement("td");
    td.textContent = text(value);
    row.appendChild(td);
    return td;
}

function renderCustomers(customers) {
    const body = $("customersTableBody");
    const empty = $("customersEmpty");
    if (!body) return;
    body.replaceChildren();

    if (!customers.length) {
        if (empty) empty.hidden = false;
        return;
    }
    if (empty) empty.hidden = true;

    customers.forEach(customer => {
        const row = document.createElement("tr");
        const nameCell = cell(row, customerName(customer));
        const name = document.createElement("strong");
        name.textContent = customerName(customer);
        nameCell.replaceChildren(name);
        cell(row, customer.email);
        cell(row, customer.profile?.phone);
        cell(row, formatDate(customer.createdAt));
        cell(row, pretty(verificationStatus(customer)));
        cell(row, pretty(customer.status));

        const actionCell = document.createElement("td");
        const link = document.createElement("a");
        link.className = "btn btn-secondary";
        link.textContent = "View details";
        link.href = `customer-details.html?id=${encodeURIComponent(customer.uid)}`;
        actionCell.appendChild(link);
        row.appendChild(actionCell);
        body.appendChild(row);
    });
}

function renderPagination() {
    const container = $("customersPagination");
    if (!container) return;
    container.replaceChildren();

    const previous = document.createElement("button");
    previous.type = "button";
    previous.className = "btn btn-secondary";
    previous.textContent = "Previous";
    previous.disabled = cursorStack.length === 0;
    previous.addEventListener("click", () => {
        if (!cursorStack.length) return;
        currentCursor = cursorStack.pop() || null;
        loadCustomers();
    });

    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn btn-secondary";
    next.textContent = "Next";
    next.disabled = !nextCursor;
    next.addEventListener("click", () => {
        if (!nextCursor) return;
        cursorStack.push(currentCursor);
        currentCursor = nextCursor;
        loadCustomers();
    });
    container.append(previous, next);
}

function buildFilters() {
    const params = { limit: PAGE_LIMIT };
    const search = $("customerSearch")?.value?.trim();
    const status = $("customerStatusFilter")?.value;
    let verification = $("customerVerificationFilter")?.value;

    if (search) params.search = search;
    if (status) params.status = status;
    if (verification === "approved") verification = "verified";
    if (verification) params.verificationStatus = verification;
    if (currentCursor) params.cursor = currentCursor;
    return params;
}

async function loadCustomers() {
    const api = window.AdminAPI;
    if (!api?.request) {
        alertCustomer("Admin API is not initialized.", "error");
        return;
    }

    setLoading(true);
    clearAlert();
    try {
        const response = await api.request("/admin/customers", {
            params: buildFilters()
        });
        const data = response?.data || {};
        const customers = Array.isArray(data.customers) ? data.customers : [];
        nextCursor = data.nextCursor || null;
        renderCustomers(customers);
        renderPagination();

        const count = $("customerResultsCount");
        if (count) count.textContent = `${customers.length} customers`;
    } catch (error) {
        console.error("Customer directory error:", error);
        alertCustomer(error.message || "Unable to load customers.", "error");
        renderCustomers([]);
        const count = $("customerResultsCount");
        if (count) count.textContent = "0 customers";
    } finally {
        setLoading(false);
    }
}

function applyFilters() {
    cursorStack = [];
    currentCursor = null;
    nextCursor = null;
    loadCustomers();
}

function resetFilters() {
    ["customerSearch", "customerStatusFilter", "customerVerificationFilter"].forEach(id => {
        if ($(id)) $(id).value = "";
    });
    applyFilters();
}

async function initializeCustomers() {
    if (initialized) return;
    initialized = true;
    $("applyCustomerFilters")?.addEventListener("click", applyFilters);
    $("resetCustomerFilters")?.addEventListener("click", resetFilters);
    $("customerSearch")?.addEventListener("keydown", event => {
        if (event.key === "Enter") applyFilters();
    });
    await loadCustomers();
}

export default initializeCustomers;
export { initializeCustomers };
