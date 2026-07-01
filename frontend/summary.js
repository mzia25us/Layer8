console.log("summary.js file is loading");

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();

    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");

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

    const savedReport = localStorage.getItem("layer8-latest-report");

    if (!savedReport) {
        return;
    }

    const report = JSON.parse(savedReport);

    document.getElementById("report-name").textContent = report.filename;
    document.getElementById("report-date").textContent = report.createdAt;
    document.getElementById("summary-output").textContent = report.summary;
});