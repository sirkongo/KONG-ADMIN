
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("notificationsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeNotifications() {
    const loading = $("notificationsLoading");
    if (loading) loading.hidden = true;

    alert(
        "Administrative notification broadcasting is not yet supported. The existing notifications API manages individual authenticated customers' notifications and cannot be used to broadcast messages to all customers.",
        "warning"
    );

    $("createNotificationButton")?.addEventListener("click", () => {
        $("notificationForm")?.reset();

        if ($("notificationFormDialog")) {
            $("notificationFormDialog").hidden = false;
        }

        if ($("notificationFormTitle")) {
            $("notificationFormTitle").textContent = "Create Notification";
        }

        if ($("notificationId")) $("notificationId").value = "";
    });

    $("cancelNotificationFormButton")?.addEventListener("click", () => {
        if ($("notificationFormDialog")) {
            $("notificationFormDialog").hidden = true;
        }
    });

    $("notificationForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Notification was not sent. A protected administrative notification broadcast endpoint must be implemented first.",
            "warning"
        );
    });

    $("applyNotificationFilters")?.addEventListener("click", () => {
        alert("Notification filtering requires the administrative notification API.", "warning");
    });

    $("resetNotificationFilters")?.addEventListener("click", () => {
        [
            "notificationSearch",
            "notificationTypeFilter",
            "notificationDeliveryFilter"
        ].forEach((id) => {
            if ($(id)) $(id).value = "";
        });
    });

    $("closeNotificationDeliveryDialog")?.addEventListener("click", () => {
        if ($("notificationDeliveryDialog")) {
            $("notificationDeliveryDialog").hidden = true;
        }
    });
}

export default initializeNotifications;
export { initializeNotifications };
