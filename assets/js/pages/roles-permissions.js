
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("rolesPermissionsAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

function initializeRolesPermissions() {
    const loading = $("rolesLoading");
    if (loading) loading.hidden = true;

    alert(
        "Role and permission administration is not yet connected. The backend currently defines authorization roles and protects routes, but does not expose role creation, permission editing or staff role assignment endpoints.",
        "warning"
    );

    $("createRoleButton")?.addEventListener("click", () => {
        $("roleForm")?.reset();

        if ($("roleId")) $("roleId").value = "";

        if ($("roleFormTitle")) {
            $("roleFormTitle").textContent = "Create Role";
        }

        if ($("roleFormDialog")) {
            $("roleFormDialog").hidden = false;
        }
    });

    $("cancelRoleFormButton")?.addEventListener("click", () => {
        if ($("roleFormDialog")) {
            $("roleFormDialog").hidden = true;
        }
    });

    $("roleForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Role was not saved. The backend does not currently support dynamic role creation.",
            "warning"
        );
    });

    $("roleAssignmentForm")?.addEventListener("submit", (event) => {
        event.preventDefault();

        alert(
            "Staff role assignment was not submitted. Role changes must be performed through a trusted, protected administrative backend process.",
            "warning"
        );
    });

    $("cancelRoleAssignmentButton")?.addEventListener("click", () => {
        if ($("roleAssignmentDialog")) {
            $("roleAssignmentDialog").hidden = true;
        }
    });

    $("applyRoleAssignmentFilters")?.addEventListener("click", () => {
        alert("Role assignment filters require the staff management API.", "warning");
    });
}

export default initializeRolesPermissions;
export { initializeRolesPermissions };
