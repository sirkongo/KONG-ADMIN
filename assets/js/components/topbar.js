
import { PAGE_TITLES } from "../utils/constants.js";

export function initializeTopbar() {
    const pageName = document.body.dataset.page;
    const title = document.querySelector(".admin-topbar-title");

    if (title && pageName && PAGE_TITLES[pageName]) {
        title.textContent = PAGE_TITLES[pageName];
    }

    const logoutButton = document.getElementById("adminLogoutButton");

    if (logoutButton && logoutButton.dataset.initialized !== "true") {
        logoutButton.dataset.initialized = "true";

        logoutButton.addEventListener("click", async () => {
            logoutButton.disabled = true;

            try {
                await window.AdminAuth?.logout();
            } finally {
                logoutButton.disabled = false;
            }
        });
    }

    const notificationButton = document.getElementById(
        "adminNotificationsButton"
    );

    if (
        notificationButton &&
        notificationButton.dataset.initialized !== "true"
    ) {
        notificationButton.dataset.initialized = "true";

        notificationButton.addEventListener("click", () => {
            window.location.href = "notifications.html";
        });
    }
}

export default {
    initializeTopbar
};
