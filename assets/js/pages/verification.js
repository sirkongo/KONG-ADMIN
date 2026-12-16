
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("verificationAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function loading(value) {
    if ($("verificationLoading")) {
        $("verificationLoading").hidden = !value;
    }
}

async function initializeVerification() {
    const API = window.AdminAPI;
    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    let selectedSubmission = null;

    async function loadQueue() {
        loading(true);

        try {
            const params = new URLSearchParams({ limit: "25" });

            const search = $("verificationSearch")?.value.trim();
            const status = $("verificationStatusFilter")?.value;

            if (search) params.set("search", search);
            if (status) params.set("status", status);

            const result = await API.request(
                `/admin/verification?${params}`
            );

            const data = result?.data;
            const rows = Array.isArray(data)
                ? data
                : data?.items || data?.submissions || [];

            renderRows(rows);
        } catch (error) {
            alert(error.message || "Unable to load verification queue.", "error");
        } finally {
            loading(false);
        }
    }

    function renderRows(rows) {
        const body = $("verificationTableBody");
        const empty = $("verificationEmpty");

        if (!body) return;
        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.forEach((item) => {
            const tr = document.createElement("tr");

            const values = [
                item.customerName || item.uid || "—",
                item.documentType || item.type || "—",
                item.status || "—",
                item.createdAt || item.submittedAt || "—"
            ];

            values.forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            const action = document.createElement("td");
            const button = document.createElement("button");

            button.type = "button";
            button.textContent = "Review";

            button.addEventListener("click", () => {
                const id = item.id || item.submissionId;

                if (!id) {
                    alert("Submission identifier is missing.", "error");
                    return;
                }

                openSubmission(id);
            });

            action.appendChild(button);
            tr.appendChild(action);
            body.appendChild(tr);
        });
    }

    async function openSubmission(id) {
        try {
            const result = await API.request(
                `/verification/review/${encodeURIComponent(id)}`
            );

            selectedSubmission = result?.data;

            if (!selectedSubmission) {
                throw new Error("Submission details were not returned.");
            }

            const item = selectedSubmission;

            if ($("verificationReviewSection")) {
                $("verificationReviewSection").hidden = false;
            }

            if ($("verificationCustomerName")) {
                $("verificationCustomerName").textContent =
                    item.customerName || item.uid || "—";
            }

            if ($("verificationDocumentType")) {
                $("verificationDocumentType").textContent =
                    item.documentType || item.type || "—";
            }

            if ($("verificationSubmissionDate")) {
                $("verificationSubmissionDate").textContent =
                    item.createdAt || item.submittedAt || "—";
            }

            const viewer = $("verificationDocumentViewer");
            if (viewer) {
                viewer.replaceChildren();

                const files = item.documents || item.files || [];

                files.forEach((file) => {
                    const link = document.createElement("a");
                    link.textContent = file.name || "View document";
                    link.href = file.signedUrl || file.viewUrl || "#";
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                    if (!file.signedUrl && !file.viewUrl) {
                        link.textContent += " (secure URL unavailable)";
                        link.removeAttribute("href");
                    }

                    viewer.appendChild(link);
                });
            }
        } catch (error) {
            alert(error.message || "Unable to retrieve submission.", "error");
        }
    }

    async function decide(decision) {
        if (!selectedSubmission) {
            alert("Select a verification submission first.", "warning");
            return;
        }

        const reason = $("verificationReviewReason")?.value.trim();

        if (!reason) {
            alert("A review reason is required.", "warning");
            return;
        }

        const id = selectedSubmission.id || selectedSubmission.submissionId;

        try {
            await API.request(
                `/verification/review/${encodeURIComponent(id)}/decision`,
                {
                    method: "POST",
                    body: { decision, reason }
                }
            );

            alert("Verification decision recorded.", "success");

            selectedSubmission = null;

            if ($("verificationReviewSection")) {
                $("verificationReviewSection").hidden = true;
            }

            await loadQueue();
        } catch (error) {
            alert(error.message || "Unable to record decision.", "error");
        }
    }

    $("applyVerificationFilters")?.addEventListener("click", loadQueue);

    $("approveVerificationButton")?.addEventListener("click",
        () => decide("approved"));

    $("rejectVerificationButton")?.addEventListener("click",
        () => decide("rejected"));

    $("requestResubmissionButton")?.addEventListener("click",
        () => decide("resubmission_required"));

    await loadQueue();
}

export default initializeVerification;
export { initializeVerification };
