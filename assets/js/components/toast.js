
let toastContainer = null;

function getContainer() {
    if (toastContainer?.isConnected) {
        return toastContainer;
    }

    toastContainer = document.getElementById("adminToastContainer");

    if (!toastContainer) {
        toastContainer = document.createElement("div");
        toastContainer.id = "adminToastContainer";
        toastContainer.className = "admin-toast-container";
        toastContainer.setAttribute("aria-live", "polite");
        toastContainer.setAttribute("aria-atomic", "false");

        document.body.appendChild(toastContainer);
    }

    return toastContainer;
}

export function showToast(message, type = "info", duration = 4000) {
    const container = getContainer();
    const toast = document.createElement("div");

    const allowedTypes = ["success", "error", "warning", "info"];
    const normalizedType = allowedTypes.includes(type) ? type : "info";

    toast.className = `admin-toast admin-toast-${normalizedType}`;
    toast.setAttribute("role", normalizedType === "error" ? "alert" : "status");

    const text = document.createElement("span");
    text.textContent = String(message || "Something happened.");

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "×";
    closeButton.setAttribute("aria-label", "Dismiss notification");

    closeButton.addEventListener("click", () => toast.remove());

    toast.append(text, closeButton);
    container.appendChild(toast);

    if (duration > 0) {
        window.setTimeout(() => {
            toast.remove();
        }, duration);
    }

    return toast;
}

export function clearToasts() {
    getContainer().replaceChildren();
}

export default {
    showToast,
    clearToasts
};
