
export function renderDataTable(options = {}) {
    const {
        container,
        columns = [],
        rows = [],
        emptyMessage = "No records found.",
        rowKey = "id"
    } = options;

    const tableBody = typeof container === "string"
        ? document.querySelector(container)
        : container;

    if (!tableBody) {
        throw new Error("Data table container was not found.");
    }

    tableBody.replaceChildren();

    if (!Array.isArray(rows) || rows.length === 0) {
        const table = tableBody.closest("table");
        const columnCount = columns.length || 1;

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = columnCount;
        cell.className = "data-table-empty";
        cell.textContent = emptyMessage;

        row.appendChild(cell);
        tableBody.appendChild(row);

        return;
    }

    rows.forEach((record) => {
        const row = document.createElement("tr");

        if (record[rowKey] !== undefined) {
            row.dataset.rowId = String(record[rowKey]);
        }

        columns.forEach((column) => {
            const cell = document.createElement("td");

            if (typeof column.render === "function") {
                const rendered = column.render(record);

                if (rendered instanceof Node) {
                    cell.appendChild(rendered);
                } else {
                    cell.textContent = rendered == null
                        ? ""
                        : String(rendered);
                }
            } else {
                const value = record[column.key];

                cell.textContent = value == null ? "" : String(value);
            }

            if (column.className) {
                cell.className = column.className;
            }

            row.appendChild(cell);
        });

        tableBody.appendChild(row);
    });
}

export function createActionButton(label, callback, options = {}) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.className = options.className || "btn btn-secondary";

    if (options.title) {
        button.title = options.title;
    }

    if (options.disabled) {
        button.disabled = true;
    }

    button.addEventListener("click", (event) => {
        event.preventDefault();
        callback?.(event);
    });

    return button;
}

export function setTableLoading(container, message = "Loading records…") {
    const tableBody = typeof container === "string"
        ? document.querySelector(container)
        : container;

    if (!tableBody) return;

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    const table = tableBody.closest("table");
    const columnCount = table?.querySelectorAll("thead th").length || 1;

    cell.colSpan = columnCount;
    cell.textContent = message;

    row.appendChild(cell);
    tableBody.replaceChildren(row);
}

export default {
    renderDataTable,
    createActionButton,
    setTableLoading
};
