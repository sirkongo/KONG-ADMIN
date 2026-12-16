
import * as DataTable from "./components/data-table.js";
import * as ConfirmDialog from "./components/confirm-dialog.js";
import * as Sidebar from "./components/sidebar.js";
import * as Topbar from "./components/topbar.js";
import * as Pagination from "./components/pagination.js";
import * as Modal from "./components/modal.js";
import * as Toast from "./components/toast.js";

export {
    DataTable,
    ConfirmDialog,
    Sidebar,
    Topbar,
    Pagination,
    Modal,
    Toast
};

export function initializeSharedComponents() {
    Sidebar.initializeSidebar();
    Topbar.initializeTopbar();
}

const AdminComponents = {
    DataTable,
    ConfirmDialog,
    Sidebar,
    Topbar,
    Pagination,
    Modal,
    Toast,
    initializeSharedComponents
};

window.AdminComponents = AdminComponents;

export default AdminComponents;
