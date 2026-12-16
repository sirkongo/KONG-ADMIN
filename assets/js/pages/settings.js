
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("settingsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeSettings() {
    const loading = $("settingsLoading");
    if (loading) loading.hidden = true;

    alert(
        "Administrative settings are not yet connected. The backend contains administrative settings service functions, but their staff-protected routes have not been mounted.",
        "warning"
    );

    const sections = {
        showBusinessSettings: "businessSettingsSection",
        showBookingSettings: "bookingSettingsSection",
        showPricingSettings: "pricingSettingsSection",
        showPaymentSettings: "paymentSettingsSection",
        showNotificationSettings: "notificationSettingsSection",
        showVerificationSettings: "verificationSettingsSection"
    };

    Object.entries(sections).forEach(([buttonId, sectionId]) => {
        $(buttonId)?.addEventListener("click", () => {
            Object.values(sections).forEach((id) => {
                if ($(id)) $(id).hidden = true;
            });

            if ($(sectionId)) $(sectionId).hidden = false;
        });
    });

    const forms = [
        "businessSettingsForm",
        "bookingSettingsForm",
        "platformPricingSettingsForm",
        "paymentSettingsForm",
        "notificationSettingsForm",
        "verificationSettingsForm"
    ];

    forms.forEach((formId) => {
        $(formId)?.addEventListener("submit", (event) => {
            event.preventDefault();

            alert(
                "Settings were not changed. The administrative settings routes must be mounted and authorized in the backend first.",
                "warning"
            );
        });
    });
}

export default initializeSettings;
export { initializeSettings };
