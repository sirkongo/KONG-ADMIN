
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("transactionsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

async function initializeTransactions() {
    const API = window.AdminAPI;

    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    let rows = [];

    async function loadTransactions() {
        const loading = $("transactionsLoading");
        if (loading) loading.hidden = false;

        try {
            const params = new URLSearchParams({ limit: "50" });

            const search = $("transactionSearch")?.value.trim();
            const type = $("transactionTypeFilter")?.value;
            const status = $("transactionStatusFilter")?.value;
            const start = $("transactionStartDate")?.value;
            const end = $("transactionEndDate")?.value;

            if (search) params.set("search", search);
            if (type) params.set("type", type);
            if (status) params.set("status", status);
            if (start) params.set("startDate", start);
            if (end) params.set("endDate", end);

            const result = await API.request(
                `/admin/payments?${params}`
            );

            const data = result?.data;

            rows = Array.isArray(data)
                ? data
                : data?.items || data?.payments || [];

            renderRows();

            alert(
                "The current transaction view is based on payment records. A dedicated transaction ledger is not yet available.",
                "warning"
            );
        } catch (error) {
            alert(error.message || "Unable to load transactions.", "error");
        } finally {
            if (loading) loading.hidden = true;
        }
    }

    function renderRows() {
        const body = $("transactionsTableBody");
        const empty = $("transactionsEmpty");

        if (!body) return;
        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.forEach((item) => {
            const tr = document.createElement("tr");

            const amount = item.amountMinor != null
                ? `${item.currency || ""} ${(item.amountMinor / 100).toFixed(2)}`
                : item.amountFormatted || "—";

            [
                item.reference || item.id || "—",
                item.type || item.paymentMethod || "Payment",
                item.uid || item.customerName || "—",
                amount,
                item.status || "—",
                item.createdAt || "—"
            ].forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            body.appendChild(tr);
        });
    }

    $("applyTransactionFilters")?.addEventListener("click", loadTransactions);

    $("resetTransactionFilters")?.addEventListener("click", () => {
        [
            "transactionSearch",
            "transactionTypeFilter",
            "transactionStatusFilter",
            "transactionStartDate",
            "transactionEndDate"
        ].forEach((id) => {
            if ($(id)) $(id).value = "";
        });

        loadTransactions();
    });

    $("exportTransactionsButton")?.addEventListener("click", () => {
        if (!rows.length) {
            alert("There are no transactions to export.", "warning");
            return;
        }

        const headers = [
            "Reference", "Type", "Customer", "Amount", "Status", "Date"
        ];

        const csvRows = [
            headers,
            ...rows.map((item) => [
                item.reference || item.id || "",
                item.type || item.paymentMethod || "Payment",
                item.uid || item.customerName || "",
                item.amountMinor ?? "",
                item.status || "",
                item.createdAt || ""
            ])
        ];

        const csv = csvRows.map((row) =>
            row.map((value) =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "sirkong-transactions.csv";
        link.click();

        URL.revokeObjectURL(url);
    });

    await loadTransactions();
}

export default initializeTransactions;
export { initializeTransactions };
