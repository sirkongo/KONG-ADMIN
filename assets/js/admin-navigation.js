
import { canAccessPage } from "./utils/permissions.js";
import { initializeSidebar } from "./components/sidebar.js";
import { initializeTopbar } from "./components/topbar.js";

function pageFromHref(href) {
    const filename = href.split("/").pop()?.split("?")[0] || "";
    return filename.replace(".html", "");
}

export function updateNavigationForRole(role) {
    document.querySelectorAll(".admin-sidebar-nav a[href]").forEach((link) => {
        const page = pageFromHref(link.getAttribute("href"));

        if (!page || page === "dashboard") {
            link.hidden = false;
            return;
        }

        link.hidden = !canAccessPage(role, page);
    });
}

export function setActiveNavigation(pageName) {
    document.querySelectorAll(".admin-sidebar-nav a").forEach((link) => {
        const linkPage = pageFromHref(link.getAttribute("href") || "");

        const active = linkPage === pageName;

        link.classList.toggle("active", active);

        if (active) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

export function initializeNavigation() {
    const user = window.AdminAuth?.getCurrentUser();

    if (user?.role) {
        updateNavigationForRole(user.role);
    }

    const pageName = document.body.dataset.page;

    if (pageName) {
        setActiveNavigation(pageName);
    }

    initializeSidebar();
    initializeTopbar();
}

export default {
    initializeNavigation,
    updateNavigationForRole,
    setActiveNavigation
};
