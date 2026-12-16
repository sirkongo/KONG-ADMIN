
const $ = (id) => document.getElementById(id);

function showAlert(message, type = "info") {
    const el = $("rentalsAlert");
    if (!el) return;

    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeRentals() {
    const loading = $("rentalsLoading");

    if (loading) loading.hidden = true;

    // The current /rentals routes are customer-owned routes.
    // They use the authenticated customer UID and must not be used
    // as an unrestricted staff rental listing.

    showAlert(
        "Staff rental management is not yet connected. The backend currently exposes customer-owned rental routes only. A protected /admin/rentals API is required.",
        "warning"
    );

    $("applyRentalFilters")?.addEventListener("click", () => {
        showAlert(
            "Rental filters will be available when the staff rental API is implemented.",
            "warning"
        );
    });

    $("resetRentalFilters")?.addEventListener("click", () => {
        if ($("rentalSearch")) $("rentalSearch").value = "";
        if ($("rentalStatusFilter")) $("rentalStatusFilter").value = "";

        showAlert(
            "Filters reset. Staff rental data is not yet available.",
            "warning"
        );
    });

    $("confirmRentalAction")?.addEventListener("click", (event) => {
        event.preventDefault();

        showAlert(
            "This action requires a protected staff rental-management endpoint.",
            "warning"
        );
    });

    $("saveRentalCondition")?.addEventListener("click", (event) => {
        event.preventDefault();

        showAlert(
            "Rental condition updates are not yet supported by the backend.",
            "warning"
        );
    });
}

export default initializeRentals;
export { initializeRentals };
