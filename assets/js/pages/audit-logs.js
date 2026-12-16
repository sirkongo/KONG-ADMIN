
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("auditLogsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function loading(value) {
    if ($("auditLogsLoading")) {
        $("auditLogsLoading").hidden = !value;
    }
}

async function initializeAuditLogs() {
    const API = window.AdminAPI;

    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    let logs = [];

    async function loadLogs() {
        loading(true);

        try {
            const params = new URLSearchParams({ limit: "50" });

            const search = $("auditSearch")?.value.trim();
            const actor = $("auditActorFilter")?.value;
            const action = $("auditActionFilter")?.value;
            const outcome = $("auditOutcomeFilter")?.value;
            const start = $("auditStartDate")?.value;
            const end = $("auditEndDate")?.value;

            if (search) params.set("search", search);
            if (actor) params.set("actorUid", actor);
            if (action) params.set("action", action);
            if (outcome) params.set("outcome", outcome);
            if (start) params.set("startDate", start);
            if (end) params.set("endDate", end);

            const result = await API.request(
                `/admin/audit?${params}`
            );

            const data = result?.data;

            logs = Array.isArray(data)
                ? data
                : data?.items || data?.logs || [];

            renderLogs();
        } catch (error) {
            alert(error.message || "Unable to retrieve audit logs.", "error");
        } finally {
            loading(false);
        }
    }

    function renderLogs() {
        const body = $("auditLogsTableBody");
        const empty = $("auditLogsEmpty");

        if (!body) return;
        body.replaceChildren();

        if (!logs.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        logs.forEach((log) => {
            const tr = document.createElement("tr");

            [
                log.actorUid || log.staffUid || "—",
                log.actorRole || "—",
                log.action || "—",
                log.targetType || "—",
                log.outcome || "—",
                log.createdAt || log.timestamp || "—"
            ].forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            const actionCell = document.createElement("td");
            const view = document.createElement("button");

            view.type = "button";
            view.textContent = "View";

            view.addEventListener("click", () => {
                showLogDetails(log);
            });

            actionCell.appendChild(view);
            tr.appendChild(actionCell);

            body.appendChild(tr);
        });
    }

    function showLogDetails(log) {
        const section = $("auditLogDetailsSection");

        if (section) section.hidden = false;

        const values = {
            auditDetailEventId: log.id || log.eventId,
            auditDetailActorUid: log.actorUid || log.staffUid,
            auditDetailActorRole: log.actorRole,
            auditDetailAction: log.action,
            auditDetailTargetType: log.targetType,
            auditDetailTargetId: log.targetId,
            auditDetailTimestamp: log.createdAt || log.timestamp,
            auditDetailOutcome: log.outcome,
            auditDetailRequestReference: log.requestId
        };

        Object.entries(values).forEach(([id, value]) => {
            if ($(id)) $(id).textContent = value ?? "—";
        });

        const metadata = $("auditDetailSafeMetadata");

        if (metadata) {
            metadata.textContent = JSON.stringify(
                log.safeMetadata || log.metadata || {},
                null,
                2
            );
        }
    }

    $("applyAuditFilters")?.addEventListener("click", loadLogs);

    $("resetAuditFilters")?.addEventListener("click", () => {
        [
            "auditSearch",
            "auditActorFilter",
            "auditActionFilter",
            "auditOutcomeFilter",
            "auditStartDate",
            "auditEndDate"
        ].forEach((id) => {
            if ($(id)) $(id).value = "";
        });

        loadLogs();
    });

    $("refreshAuditLogsButton")?.addEventListener("click", loadLogs);

    $("closeAuditDetailsButton")?.addEventListener("click", () => {
        if ($("auditLogDetailsSection")) {
            $("auditLogDetailsSection").hidden = true;
        }
    });

    await loadLogs();
}

export default initializeAuditLogs;
export { initializeAuditLogs };
