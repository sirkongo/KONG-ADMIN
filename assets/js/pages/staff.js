
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("staffAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeStaff() {
    const loading = $("staffLoading");
    if (loading) loading.hidden = true;

    alert(
        "Staff management requires administrative staff endpoints. The backend has staff role authorization middleware, but does not yet implement staff listing, invitation, creation, suspension or removal.",
        "warning"
    );

    $("addStaffButton")?.addEventListener("click", () => {
        $("staffForm")?.reset();

        if ($("staffId")) $("staffId").value = "";

        if ($("staffFormTitle")) {
            $("staffFormTitle").textContent = "Add Staff Member";
        }

        if ($("staffFormDialog")) {
            $("staffFormDialog").hidden = false;
        }
    });

    $("cancelStaffFormButton")?.addEventListener("click", () => {
        if ($("staffFormDialog")) {
            $("staffFormDialog").hidden = true;
        }
    });

    $("staffForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Staff changes were not saved. A protected staff-management API must be implemented first.",
            "warning"
        );
    });

    $("applyStaffFilters")?.addEventListener("click", () => {
        alert("Staff filtering requires the administrative staff API.", "warning");
    });

    $("resetStaffFilters")?.addEventListener("click", () => {
        ["staffSearch", "staffRoleFilter", "staffStatusFilter"].forEach((id) => {
            if ($(id)) $(id).value = "";
        });
    });
}

export default initializeStaff;
export { initializeStaff };
