console.log("summary.js file is loading");

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();

    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    const summaryOutput = document.getElementById("summary-output");

    if (!sidebarToggle || !sidebar) {
        console.error("Summary page could not find the sidebar elements.");
        return;
    }

    sidebarToggle.addEventListener("click", () => {
        const sidebarIsHidden =
            document.body.classList.toggle("sidebar-hidden");

        sidebarToggle.setAttribute(
            "aria-expanded",
            (!sidebarIsHidden).toString()
        );

        sidebarToggle.innerHTML =
            `<i data-lucide="columns-2"></i>`;

        lucide.createIcons();
    });

    const params = new URLSearchParams(window.location.search);
    const reportId = params.get("id");

    const statsTab = document.querySelector('a[href="/frontend/dashboard.html"]');

    if (statsTab && reportId) {
        statsTab.href = `/frontend/dashboard.html?id=${reportId}`;
    }

    if (!reportId) {
        document.getElementById("summary-output").textContent =
            "No report ID was found in the URL.";
        return;
    }

    fetch(`/reports/${reportId}`)
        .then((response) => {
            if (!response.ok) {
                throw new Error("Report could not be loaded.");
            }

            return response.json();
        })
        .then((report) => {
            document.getElementById("report-name").textContent = report.filename;
            document.getElementById("report-date").textContent = report.created_at;
            renderSummarySections(report.summary);
        })
        .catch((error) => {
            console.error("Summary page error:", error);

            document.getElementById("summary-output").textContent =
                "Layer8 could not load this saved report.";
        });

function renderSummarySections(summaryText) {
    const sections = summaryText.split(/\n(?=\d+\.\s)/);

    const icons = ["sparkles", "search", "leaf", "shield-check", "sprout"];

    summaryOutput.innerHTML = sections.map((section, index) => {
        const lines = section.trim().split("\n");
        const title = lines[0].replace(/^\d+\.\s*/, "");
        const body = lines.slice(1).join("\n");

        return `
            <article class="summary-section">
                <div class="section-icon">
                    <i data-lucide="${icons[index] || "circle"}"></i>
                </div>

                <div>
                    <h2>${title}</h2>
                    <p>${body}</p>
                </div>
            </article>
        `;
    }).join("");

    lucide.createIcons();
}
});