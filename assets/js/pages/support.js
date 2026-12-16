
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("supportAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function loading(value) {
    if ($("supportLoading")) {
        $("supportLoading").hidden = !value;
    }
}

async function initializeSupport() {
    const API = window.AdminAPI;

    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    let selectedTicket = null;

    async function loadTickets() {
        loading(true);

        try {
            const params = new URLSearchParams({ limit: "50" });

            const status = $("supportStatusFilter")?.value;

            if (status) params.set("status", status);

            const result = await API.request(
                `/support/staff?${params}`
            );

            const data = result?.data;

            const rows = Array.isArray(data)
                ? data
                : data?.items || data?.tickets || [];

            renderTickets(rows);
        } catch (error) {
            alert(error.message || "Unable to load support tickets.", "error");
        } finally {
            loading(false);
        }
    }

    function renderTickets(rows) {
        const body = $("supportTicketsTableBody");
        const empty = $("supportEmpty");

        if (!body) return;

        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.forEach((ticket) => {
            const tr = document.createElement("tr");

            [
                ticket.reference || ticket.id || ticket.ticketId || "—",
                ticket.subject || "—",
                ticket.customerName || ticket.uid || "—",
                ticket.priority || "—",
                ticket.status || "—"
            ].forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            const action = document.createElement("td");
            const button = document.createElement("button");

            button.type = "button";
            button.textContent = "Manage";

            button.addEventListener("click", () => {
                selectedTicket = ticket;
                showTicket(ticket);
            });

            action.appendChild(button);
            tr.appendChild(action);
            body.appendChild(tr);
        });
    }

    function showTicket(ticket) {
        if ($("supportTicketDetails")) {
            $("supportTicketDetails").hidden = false;
        }

        if ($("supportTicketTitle")) {
            $("supportTicketTitle").textContent = ticket.subject || "Support ticket";
        }

        if ($("supportCustomerDetails")) {
            $("supportCustomerDetails").textContent =
                ticket.customerName || ticket.uid || "Customer details unavailable";
        }

        if ($("supportTicketId")) {
            $("supportTicketId").value =
                ticket.id || ticket.ticketId || "";
        }

        if ($("supportTicketPriority")) {
            $("supportTicketPriority").value = ticket.priority || "";
        }

        if ($("supportTicketStatus")) {
            $("supportTicketStatus").value = ticket.status || "";
        }

        const conversation = $("supportTicketConversation");

        if (conversation) {
            conversation.replaceChildren();

            (ticket.messages || ticket.replies || []).forEach((message) => {
                const item = document.createElement("p");

                item.textContent =
                    `${message.senderName || message.senderRole || "Message"}: ${message.message || message.body || ""}`;

                conversation.appendChild(item);
            });
        }
    }

    $("supportTicketUpdateForm")?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const id = $("supportTicketId")?.value ||
            selectedTicket?.id ||
            selectedTicket?.ticketId;

        if (!id) {
            alert("Select a ticket first.", "warning");
            return;
        }

        try {
            await API.request(
                `/support/staff/${encodeURIComponent(id)}/status`,
                {
                    method: "PATCH",
                    body: {
                        status: $("supportTicketStatus")?.value,
                        priority: $("supportTicketPriority")?.value
                    }
                }
            );

            alert("Support ticket updated.", "success");
            await loadTickets();
        } catch (error) {
            alert(error.message || "Unable to update ticket.", "error");
        }
    });

    $("saveSupportTicketButton")?.addEventListener("click", async (event) => {
        event.preventDefault();

        const id = $("supportTicketId")?.value;
        const message = $("supportReply")?.value.trim();

        if (!id || !message) {
            alert("Select a ticket and provide a message.", "warning");
            return;
        }

        // This endpoint must be a customer-visible staff reply endpoint.
        // The current backend does not mount that operation.
        alert(
            "Staff replies are not yet connected. The backend currently has an internal-note endpoint, which must not be used as a customer-visible reply.",
            "warning"
        );
    });

    $("applySupportFilters")?.addEventListener("click", loadTickets);

    $("resetSupportFilters")?.addEventListener("click", () => {
        if ($("supportSearch")) $("supportSearch").value = "";
        if ($("supportStatusFilter")) $("supportStatusFilter").value = "";
        if ($("supportPriorityFilter")) $("supportPriorityFilter").value = "";

        loadTickets();
    });

    await loadTickets();
}

export default initializeSupport;
export { initializeSupport };
