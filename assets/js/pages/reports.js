
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("reportsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeReports() {
    const loading = $("reportsLoading");
    if (loading) loading.hidden = true;

    alert(
        "Report generation is not yet connected. The backend needs a protected reporting endpoint that aggregates bookings, rentals, customers and verified payment records.",
        "warning"
    );

    $("generateReportButton")?.addEventListener("click", (event) => {
        event.preventDefault();

        const type = $("reportType")?.value;
        const start = $("reportStartDate")?.value;
        const end = $("reportEndDate")?.value;

        if (!type || !start || !end) {
            alert("Select a report type and date range.", "warning");
            return;
        }

        if (new Date(start) > new Date(end)) {
            alert("The start date cannot be after the end date.", "warning");
            return;
        }

        alert(
            "Report generation is unavailable until the backend reporting API is implemented.",
            "warning"
        );
    });

    $("resetReportFiltersButton")?.addEventListener("click", () => {
        if ($("reportType")) $("reportType").value = "";
        if ($("reportStartDate")) $("reportStartDate").value = "";
        if ($("reportEndDate")) $("reportEndDate").value = "";
    });

    $("exportReportCsvButton")?.addEventListener("click", () => {
        alert("There is no report data available to export.", "warning");
    });

    $("exportReportPdfButton")?.addEventListener("click", () => {
        alert("There is no report data available to export.", "warning");
    });
}

export default initializeReports;
export { initializeReports };
