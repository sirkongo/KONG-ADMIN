
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("paymentsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function loading(value) {
    if ($("paymentsLoading")) {
        $("paymentsLoading").hidden = !value;
    }
}

async function initializePayments() {
    const API = window.AdminAPI;

    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    let payments = [];

    async function loadPayments() {
        loading(true);

        try {
            const params = new URLSearchParams({ limit: "50" });

            const search = $("paymentSearch")?.value.trim();
            const status = $("paymentStatusFilter")?.value;
            const provider = $("paymentProviderFilter")?.value;
            const start = $("paymentStartDate")?.value;
            const end = $("paymentEndDate")?.value;

            if (search) params.set("search", search);
            if (status) params.set("status", status);
            if (provider) params.set("provider", provider);
            if (start) params.set("startDate", start);
            if (end) params.set("endDate", end);

            const result = await API.request(
                `/admin/payments?${params}`
            );

            const data = result?.data;

            payments = Array.isArray(data)
                ? data
                : data?.items || data?.payments || [];

            renderPayments(payments);
        } catch (error) {
            alert(error.message || "Unable to retrieve payments.", "error");
        } finally {
            loading(false);
        }
    }

    function renderPayments(rows) {
        const body = $("paymentsTableBody");
        const empty = $("paymentsEmpty");

        if (!body) return;
        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.forEach((payment) => {
            const tr = document.createElement("tr");

            const amount = payment.amountMinor != null
                ? `${payment.currency || ""} ${(payment.amountMinor / 100).toFixed(2)}`
                : payment.amountFormatted || "—";

            [
                payment.reference || payment.id || "—",
                payment.customerName || payment.uid || "—",
                amount,
                payment.provider || payment.paymentMethod || "—",
                payment.status || "—",
                payment.createdAt || "—"
            ].forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            const actionCell = document.createElement("td");

            const reconcile = document.createElement("button");
            reconcile.type = "button";
            reconcile.textContent = "Reconcile";

            reconcile.addEventListener("click", () => {
                reconcilePayment(payment.id || payment.paymentId);
            });

            actionCell.appendChild(reconcile);
            tr.appendChild(actionCell);
            body.appendChild(tr);
        });
    }

    async function reconcilePayment(paymentId) {
        if (!paymentId) {
            alert("Payment identifier is missing.", "error");
            return;
        }

        try {
            await API.request(
                `/admin/payments/${encodeURIComponent(paymentId)}/reconcile`,
                { method: "POST", body: {} }
            );

            alert("Payment reconciliation requested.", "success");
            await loadPayments();
        } catch (error) {
            alert(error.message || "Reconciliation failed.", "error");
        }
    }

    $("applyPaymentFilters")?.addEventListener("click", loadPayments);

    $("resetPaymentFilters")?.addEventListener("click", () => {
        [
            "paymentSearch",
            "paymentStatusFilter",
            "paymentProviderFilter",
            "paymentStartDate",
            "paymentEndDate"
        ].forEach((id) => {
            if ($(id)) $(id).value = "";
        });

        loadPayments();
    });

    $("reconcilePaymentButton")?.addEventListener("click", async (event) => {
        event.preventDefault();

        const reference = $("reconciliationReference")?.value.trim();

        if (!reference) {
            alert("Enter a payment identifier.", "warning");
            return;
        }

        await reconcilePayment(reference);
    });

    await loadPayments();
}

export default initializePayments;
export { initializePayments };
