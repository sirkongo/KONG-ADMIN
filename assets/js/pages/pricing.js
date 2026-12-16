
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("pricingAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializePricing() {
    // The current backend has no staff pricing-rule or pricing-fee
    // management endpoints. Customer settings are not administrative
    // pricing APIs and must not be used as a substitute.

    const loading = $("pricingLoading");
    if (loading) loading.hidden = true;

    alert(
        "Pricing management requires protected backend endpoints for pricing rules and additional fees. No pricing changes have been submitted.",
        "warning"
    );

    $("pricingForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Saving pricing rules is not available until the backend implements administrative pricing management.",
            "warning"
        );
    });

    $("pricingFeeForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Saving pricing fees is not available until the backend implements administrative fee management.",
            "warning"
        );
    });

    $("resetPricingFormButton")?.addEventListener("click", () => {
        $("pricingForm")?.reset();
    });
}

export default initializePricing;
export { initializePricing };
