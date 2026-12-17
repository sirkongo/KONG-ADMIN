/* =========================================================
   SIR KONG RIDES — ADMIN SIDEBAR
   File: assets/js/components/sidebar.js
========================================================= */

const MOBILE_BREAKPOINT = 767;

function getElements() {
    return {
        sidebar: document.getElementById("adminSidebar"),
        toggle: document.getElementById("adminSidebarToggle")
    };
}

function isMobile() {
    return window.innerWidth <= MOBILE_BREAKPOINT;
}

/* =========================================================
   OPEN SIDEBAR
========================================================= */

export function openSidebar() {
    const { sidebar, toggle } = getElements();

    if (!sidebar) return;

    sidebar.classList.add("is-open");
    sidebar.classList.remove("mobile-open");

    sidebar.setAttribute("aria-expanded", "true");
    sidebar.setAttribute("aria-hidden", "false");

    document.body.classList.add("admin-menu-open");

    toggle?.setAttribute("aria-expanded", "true");
}

/* =========================================================
   CLOSE SIDEBAR
========================================================= */

export function closeSidebar() {
    const { sidebar, toggle } = getElements();

    if (!sidebar) return;

    sidebar.classList.remove("is-open");
    sidebar.classList.remove("mobile-open");

    sidebar.setAttribute("aria-expanded", "false");
    sidebar.setAttribute("aria-hidden", "true");

    document.body.classList.remove("admin-menu-open");

    toggle?.setAttribute("aria-expanded", "false");
}

/* =========================================================
   TOGGLE SIDEBAR
========================================================= */

export function toggleSidebar() {
    const { sidebar } = getElements();

    if (!sidebar) return;

    const isOpen = sidebar.classList.contains("is-open");

    if (isOpen) {
        closeSidebar();
    } else {
        openSidebar();
    }
}

/* =========================================================
   INITIALIZE SIDEBAR
========================================================= */

export function initializeSidebar() {
    const { sidebar, toggle } = getElements();

    if (!sidebar || !toggle) {
        console.warn(
            "Admin sidebar or hamburger button was not found."
        );
        return;
    }

    if (toggle.dataset.initialized === "true") {
        return;
    }

    toggle.dataset.initialized = "true";

    // Start closed on mobile.
    if (isMobile()) {
        closeSidebar();
    } else {
        sidebar.classList.remove("is-open");
        sidebar.classList.remove("mobile-open");

        sidebar.setAttribute("aria-expanded", "true");
        sidebar.setAttribute("aria-hidden", "false");

        document.body.classList.remove("admin-menu-open");

        toggle.setAttribute("aria-expanded", "false");
    }

    // Hamburger button.
    toggle.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        toggleSidebar();
    });

    // Close when clicking outside the sidebar.
    document.addEventListener("click", (event) => {
        if (!isMobile()) return;

        if (!sidebar.classList.contains("is-open")) {
            return;
        }

        const clickedInsideSidebar = sidebar.contains(event.target);
        const clickedToggle = toggle.contains(event.target);

        if (!clickedInsideSidebar && !clickedToggle) {
            closeSidebar();
        }
    });

    // Close when pressing Escape.
    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape" &&
            sidebar.classList.contains("is-open")
        ) {
            closeSidebar();
        }
    });

    // Close the mobile sidebar when changing to desktop.
    window.addEventListener("resize", () => {
        if (!isMobile()) {
            sidebar.classList.remove("is-open");
            sidebar.classList.remove("mobile-open");

            sidebar.setAttribute("aria-expanded", "true");
            sidebar.setAttribute("aria-hidden", "false");

            document.body.classList.remove("admin-menu-open");

            toggle.setAttribute("aria-expanded", "false");
        }
    });
}

/* =========================================================
   DEFAULT EXPORT
========================================================= */

export default {
    initializeSidebar,
    openSidebar,
    closeSidebar,
    toggleSidebar
};
