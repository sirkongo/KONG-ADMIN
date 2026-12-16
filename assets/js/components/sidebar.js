
import { STORAGE_KEYS } from "../utils/constants.js";

export function initializeSidebar() {
    const sidebar = document.getElementById("adminSidebar");
    const toggle = document.getElementById("adminSidebarToggle");

    if (!sidebar || !toggle || toggle.dataset.initialized === "true") {
        return;
    }

    toggle.dataset.initialized = "true";

    const collapsed = localStorage.getItem(
        STORAGE_KEYS.sidebarCollapsed
    ) === "true";

    sidebar.classList.toggle("collapsed", collapsed);
    toggle.setAttribute("aria-expanded", String(!collapsed));

    toggle.addEventListener("click", () => {
        const isCollapsed = sidebar.classList.toggle("collapsed");

        toggle.setAttribute("aria-expanded", String(!isCollapsed));

        localStorage.setItem(
            STORAGE_KEYS.sidebarCollapsed,
            String(isCollapsed)
        );
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && window.innerWidth <= 768) {
            sidebar.classList.remove("mobile-open");
            toggle.setAttribute("aria-expanded", "false");
        }
    });
}

export function openSidebar() {
    const sidebar = document.getElementById("adminSidebar");
    const toggle = document.getElementById("adminSidebarToggle");

    sidebar?.classList.add("mobile-open");
    toggle?.setAttribute("aria-expanded", "true");
}

export function closeSidebar() {
    const sidebar = document.getElementById("adminSidebar");
    const toggle = document.getElementById("adminSidebarToggle");

    sidebar?.classList.remove("mobile-open");
    toggle?.setAttribute("aria-expanded", "false");
}

export default {
    initializeSidebar,
    openSidebar,
    closeSidebar
};
