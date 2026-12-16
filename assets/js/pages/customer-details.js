
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("customerDetailsAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeCustomerDetails() {
    const customerId = new URLSearchParams(location.search).get("id");

    if (!customerId) {
        showAlert("A customer ID is required.", "error");
        return;
    }

    const loading = $("customerDetailsLoading");
    if (loading) loading.hidden = true;

    showAlert(
        "Customer details cannot be loaded yet. The current backend only provides authenticated self-service profile endpoints, not staff access to arbitrary customer records.",
        "warning"
    );

    $("backToCustomersButton")?.addEventListener("click", () => {
        location.href = "customers.html";
    });

    $("suspendCustomerButton")?.addEventListener("click", () => {
        showAlert(
            "Customer suspension requires a protected staff account-management endpoint.",
            "warning"
        );
    });

    $("reactivateCustomerButton")?.addEventListener("click", () => {
        showAlert(
            "Customer reactivation requires a protected staff account-management endpoint.",
            "warning"
        );
    });
}

export default initializeCustomerDetails;
export { initializeCustomerDetails };
