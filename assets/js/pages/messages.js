
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("messagesAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeMessages() {
    const loading = $("messagesLoading");
    if (loading) loading.hidden = true;

    // The current messages API only provides customer-owned conversations.
    // It does not provide a staff inbox or customer support conversation
    // access. Do not query a customer-owned endpoint as an administrator.

    alert(
        "Staff messaging is not yet connected. A protected administrative conversation inbox, conversation reader and staff reply endpoints are required.",
        "warning"
    );

    $("applyConversationFilters")?.addEventListener("click", () => {
        alert("Conversation filters require the staff messaging API.", "warning");
    });

    $("resetConversationFilters")?.addEventListener("click", () => {
        if ($("conversationSearch")) $("conversationSearch").value = "";
        if ($("conversationStatusFilter")) {
            $("conversationStatusFilter").value = "";
        }
    });

    $("conversationReplyForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "The reply was not sent. The backend does not currently expose a staff conversation-reply endpoint.",
            "warning"
        );
    });

    $("closeConversationButton")?.addEventListener("click", () => {
        if ($("conversationPanel")) {
            $("conversationPanel").hidden = true;
        }
    });
}

export default initializeMessages;
export { initializeMessages };
