console.log("dashboard.js file is loading");

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();

    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    const savedReport = localStorage.getItem("layer8-latest-report");


    console.log(sidebarToggle);
    console.log(sidebar);

    if (!sidebarToggle || !sidebar) {
        console.error("Dashboard could not find the sidebar elements.");
        return;
    }

    if (savedReport) {
        const report = JSON.parse(savedReport);
        const totalPacketsValue = document.getElementById("total-packets-value");
        const topProtocolValue = document.getElementById("top-protocol-value");
        const dnsActivityValue = document.getElementById("dns-activity-value");
        const issuesFoundValue = document.getElementById("issues-found-value");
        const reportName = document.querySelector(".report-name-tab");

        totalPacketsValue.textContent = report.totalPackets;
        const protocols = Object.entries(report.protocolBreakdown);
        protocols.sort((a, b) => b[1] - a[1]);
        const topProtocol = protocols[0];

        reportName.textContent = report.filename;
        issuesFoundValue.textContent = report.issuesFound || 0;
        topProtocolValue.textContent = topProtocol[0];
        dnsActivityValue.innerHTML = `
            <p>Requests: ${report.dnsRequests || 0}</p>
            <p>Responses: ${report.dnsResponses || 0}</p>
        `;

    }

    sidebarToggle.addEventListener("click", () => {
        console.log("dashboard sidebar button clicked");

        const sidebarIsHidden =
            document.body.classList.toggle("sidebar-hidden");

        console.log(document.body.className);

        sidebarToggle.setAttribute(
            "aria-expanded",
            (!sidebarIsHidden).toString()
        );

        sidebarToggle.innerHTML =
            `<i data-lucide="columns-2"></i>`;

        lucide.createIcons();
    });
});