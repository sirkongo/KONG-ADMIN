
export function openModal(modalReference) {
    const modal = typeof modalReference === "string"
        ? document.getElementById(modalReference)
        : modalReference;

    if (!modal) {
        throw new Error("Modal element was not found.");
    }

    if (modal.tagName === "DIALOG" && typeof modal.showModal === "function") {
        if (!modal.open) modal.showModal();
        return;
    }

    modal.hidden = false;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    const focusable = modal.querySelector(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'
    );

    focusable?.focus();
}

export function closeModal(modalReference) {
    const modal = typeof modalReference === "string"
        ? document.getElementById(modalReference)
        : modalReference;

    if (!modal) return;

    if (modal.tagName === "DIALOG" && modal.open) {
        modal.close();
        return;
    }

    modal.classList.remove("is-open");
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
}

export function initializeModal(modalReference, options = {}) {
    const modal = typeof modalReference === "string"
        ? document.getElementById(modalReference)
        : modalReference;

    if (!modal || modal.dataset.modalInitialized === "true") {
        return;
    }

    modal.dataset.modalInitialized = "true";

    const closeSelector = options.closeSelector || "[data-modal-close]";

    modal.querySelectorAll(closeSelector).forEach((button) => {
        button.addEventListener("click", () => closeModal(modal));
    });

    if (options.closeOnBackdrop !== false) {
        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                closeModal(modal);
            }
        });
    }

    modal.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeModal(modal);
        }
    });
}

export default {
    openModal,
    closeModal,
    initializeModal
};
