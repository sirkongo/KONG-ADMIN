
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("promotionsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializePromotions() {
    const loading = $("promotionsLoading");
    if (loading) loading.hidden = true;

    alert(
        "Promotion management is not yet connected. The backend needs protected promotion listing, creation, updating, activation and deletion endpoints.",
        "warning"
    );

    $("createPromotionButton")?.addEventListener("click", () => {
        const dialog = $("promotionFormDialog");
        if (dialog) dialog.hidden = false;

        $("promotionFormTitle").textContent = "Create Promotion";
        $("promotionForm")?.reset();

        if ($("promotionId")) $("promotionId").value = "";
    });

    $("cancelPromotionFormButton")?.addEventListener("click", () => {
        if ($("promotionFormDialog")) {
            $("promotionFormDialog").hidden = true;
        }
    });

    $("promotionForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Promotion was not saved. The required backend endpoint is not yet implemented.",
            "warning"
        );
    });

    $("applyPromotionFilters")?.addEventListener("click", () => {
        alert(
            "Promotion filtering will be enabled when the promotion API is implemented.",
            "warning"
        );
    });

    $("resetPromotionFilters")?.addEventListener("click", () => {
        if ($("promotionSearch")) $("promotionSearch").value = "";
        if ($("promotionStatusFilter")) $("promotionStatusFilter").value = "";
    });
}

export default initializePromotions;
export { initializePromotions };
