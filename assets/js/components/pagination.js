
export function renderPagination(options = {}) {
    const {
        container,
        currentPage = 1,
        totalPages = 1,
        onPageChange,
        maxVisible = 5
    } = options;

    const element = typeof container === "string"
        ? document.querySelector(container)
        : container;

    if (!element) {
        throw new Error("Pagination container was not found.");
    }

    element.replaceChildren();

    const current = Math.max(1, Number(currentPage) || 1);
    const total = Math.max(1, Number(totalPages) || 1);

    if (total <= 1) return;

    function addButton(label, page, disabled = false, active = false) {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.disabled = disabled;
        button.className = active
            ? "pagination-button active"
            : "pagination-button";

        if (active) {
            button.setAttribute("aria-current", "page");
        }

        button.addEventListener("click", () => {
            if (!disabled && page !== current) {
                onPageChange?.(page);
            }
        });

        element.appendChild(button);
    }

    addButton("Previous", current - 1, current <= 1);

    const half = Math.floor(maxVisible / 2);
    let start = Math.max(1, current - half);
    let end = Math.min(total, start + maxVisible - 1);

    start = Math.max(1, end - maxVisible + 1);

    if (start > 1) {
        addButton("1", 1, false, current === 1);

        if (start > 2) {
            const dots = document.createElement("span");
            dots.textContent = "…";
            dots.className = "pagination-ellipsis";
            element.appendChild(dots);
        }
    }

    for (let page = start; page <= end; page++) {
        addButton(
            String(page),
            page,
            false,
            page === current
        );
    }

    if (end < total) {
        if (end < total - 1) {
            const dots = document.createElement("span");
            dots.textContent = "…";
            dots.className = "pagination-ellipsis";
            element.appendChild(dots);
        }

        addButton(String(total), total, false, current === total);
    }

    addButton("Next", current + 1, current >= total);
}

export default renderPagination;
