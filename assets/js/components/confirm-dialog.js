
export function confirmDialog(options = {}) {
    const {
        title = "Confirm action",
        message = "Are you sure you want to continue?",
        confirmText = "Confirm",
        cancelText = "Cancel",
        destructive = false
    } = options;

    return new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.className = "admin-confirm-dialog";

        const content = document.createElement("div");
        content.className = "admin-confirm-dialog-content";

        const heading = document.createElement("h2");
        heading.textContent = title;

        const description = document.createElement("p");
        description.textContent = message;

        const actions = document.createElement("div");
        actions.className = "admin-confirm-dialog-actions";

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.textContent = cancelText;
        cancelButton.className = "btn btn-secondary";

        const confirmButton = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.textContent = confirmText;
        confirmButton.className = destructive
            ? "btn btn-danger"
            : "btn btn-primary";

        actions.append(cancelButton, confirmButton);
        content.append(heading, description, actions);
        dialog.appendChild(content);

        document.body.appendChild(dialog);

        let completed = false;

        function finish(value) {
            if (completed) return;

            completed = true;
            dialog.close();
            dialog.remove();
            resolve(value);
        }

        cancelButton.addEventListener("click", () => finish(false));
        confirmButton.addEventListener("click", () => finish(true));

        dialog.addEventListener("cancel", (event) => {
            event.preventDefault();
            finish(false);
        });

        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) {
                finish(false);
            }
        });

        if (typeof dialog.showModal === "function") {
            dialog.showModal();
        } else {
            finish(window.confirm(`${title}\n\n${message}`));
        }

        confirmButton.focus();
    });
}

export default confirmDialog;
