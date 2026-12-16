
const $ = (id) => document.getElementById(id);

function alert(message, type = "info") {
    const el = $("websiteContentAlert");
    if (!el) return;
    el.textContent = message;
    el.dataset.type = type;
    el.hidden = false;
}

async function initializeWebsiteContent() {
    const API = window.AdminAPI;

    if (!API?.request) {
        alert("Admin API is unavailable.", "error");
        return;
    }

    async function loadContent() {
        const loading = $("websiteContentLoading");
        if (loading) loading.hidden = false;

        try {
            const [servicesResult, destinationsResult] =
                await Promise.allSettled([
                    API.request("/services?limit=50"),
                    API.request("/destinations?limit=50")
                ]);

            const services = servicesResult.status === "fulfilled"
                ? extractRows(servicesResult.value?.data, "services")
                : [];

            const destinations = destinationsResult.status === "fulfilled"
                ? extractRows(destinationsResult.value?.data, "destinations")
                : [];

            renderTable("websiteServicesTableBody", "websiteServicesEmpty", services);
            renderTable("websiteDestinationsTableBody", "websiteDestinationsEmpty", destinations);

            alert(
                "Services and published destinations loaded where available. Homepage, banner, FAQ and footer management require additional backend endpoints.",
                "warning"
            );
        } catch (error) {
            alert(error.message || "Unable to load website content.", "error");
        } finally {
            if (loading) loading.hidden = true;
        }
    }

    function extractRows(data, key) {
        if (Array.isArray(data)) return data;
        return data?.items || data?.[key] || [];
    }

    function renderTable(bodyId, emptyId, rows) {
        const body = $(bodyId);
        const empty = $(emptyId);

        if (!body) return;

        body.replaceChildren();

        if (!rows.length) {
            if (empty) empty.hidden = false;
            return;
        }

        if (empty) empty.hidden = true;

        rows.forEach((item) => {
            const tr = document.createElement("tr");

            [
                item.title || item.name || "—",
                item.description || "—",
                item.status || (item.published ? "published" : "—")
            ].forEach((value) => {
                const td = document.createElement("td");
                td.textContent = String(value);
                tr.appendChild(td);
            });

            body.appendChild(tr);
        });
    }

    $("contentSectionNavigation")?.querySelectorAll("button")
        .forEach((button) => {
            button.addEventListener("click", () => {
                const sections = [
                    "homepageContentSection",
                    "bannerContentSection",
                    "faqContentSection",
                    "serviceContentSection",
                    "destinationContentSection",
                    "footerContentSection"
                ];

                sections.forEach((id) => {
                    if ($(id)) $(id).hidden = true;
                });

                const mapping = {
                    showHomepageContent: "homepageContentSection",
                    showBannerContent: "bannerContentSection",
                    showFaqContent: "faqContentSection",
                    showServiceContent: "serviceContentSection",
                    showDestinationContent: "destinationContentSection",
                    showFooterContent: "footerContentSection"
                };

                const target = mapping[button.id];

                if (target && $(target)) {
                    $(target).hidden = false;
                }
            });
        });

    [
        "homepageContentForm",
        "footerContentForm",
        "contentItemForm"
    ].forEach((id) => {
        $(id)?.addEventListener("submit", (event) => {
            event.preventDefault();

            alert(
                "This content type does not yet have an administrative backend endpoint.",
                "warning"
            );
        });
    });

    $("addBannerButton")?.addEventListener("click", () => {
        alert("Banner management requires a dedicated backend content endpoint.", "warning");
    });

    $("addFaqButton")?.addEventListener("click", () => {
        alert("FAQ management requires a dedicated backend content endpoint.", "warning");
    });

    await loadContent();
}

export default initializeWebsiteContent;
export { initializeWebsiteContent };
