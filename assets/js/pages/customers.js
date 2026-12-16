
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("customersAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeCustomers() {
    const loading = $("customersLoading");

    if (loading) loading.hidden = true;

    // /users/me and /profile return the authenticated user's own record.
    // They are not staff customer-search endpoints.

    showAlert(
        "Customer management is not yet connected. The backend needs a protected staff customer-list endpoint with pagination and filters.",
        "warning"
    );

    $("applyCustomerFilters")?.addEventListener("click", () => {
        showAlert(
            "Customer search requires the staff customer-management API.",
            "warning"
        );
    });

    $("resetCustomerFilters")?.addEventListener("click", () => {
        ["customerSearch", "customerStatusFilter",
            "customerVerificationFilter"].forEach((id) => {
            if ($(id)) $(id).value = "";
        });
    });
}

export default initializeCustomers;
export { initializeCustomers };
