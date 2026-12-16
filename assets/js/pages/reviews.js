
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("reviewsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeReviews() {
    const loading = $("reviewsLoading");
    if (loading) loading.hidden = true;

    alert(
        "Review moderation is not yet connected. The backend currently supports public approved reviews and customers' own reviews, but has no protected staff moderation endpoints.",
        "warning"
    );

    $("applyReviewFilters")?.addEventListener("click", () => {
        alert("Review filtering requires the administrative moderation API.", "warning");
    });

    $("resetReviewFilters")?.addEventListener("click", () => {
        if ($("reviewSearch")) $("reviewSearch").value = "";
        if ($("reviewRatingFilter")) $("reviewRatingFilter").value = "";
        if ($("reviewStatusFilter")) $("reviewStatusFilter").value = "";
    });

    $("reviewResponseForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "The response was not published. A staff review-response endpoint must be implemented first.",
            "warning"
        );
    });

    [
        "approveReviewButton",
        "rejectReviewButton",
        "flagReviewButton",
        "publishReviewResponseButton"
    ].forEach((id) => {
        $(id)?.addEventListener("click", () => {
            alert(
                "This review action requires a protected backend moderation endpoint.",
                "warning"
            );
        });
    });
}

export default initializeReviews;
export { initializeReviews };
