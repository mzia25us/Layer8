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
        const topConversationsBody = document.getElementById("top-conversations-body");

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

        topConversationsBody.innerHTML = "";

        const conversations = report.topConversations || [];

        if (conversations.length === 0) {
            topConversationsBody.innerHTML = `
                <tr>
                    <td colspan="3">No conversations found.</td>
                </tr>
            `;
        } else {
            conversations.forEach((conversation) => {
                const row = document.createElement("tr");

                row.innerHTML = `
                    <td>${conversation.source}</td>
                    <td>${conversation.destination}</td>
                    <td>${conversation.packet_count}</td>
                `;
                topConversationsBody.appendChild(row);
            });
        }

        const protocolChart = document.getElementById("protocol-chart");
        const protocolBreakdown = report.protocolBreakdown || {};

        new Chart(protocolChart,{
            type: "doughnut",
            data: {
                labels: Object.keys(protocolBreakdown),
                datasets: [
                    {
                        data: Object.values(protocolBreakdown),
                        backgroundColor: [
                            "#6f4fd8",
                            "#2f9ae0",
                            "#65b88f",
                            "#e3a73b",
                            "#d95f76"
                        ]
                    }
                ]
            }
        })

        const dnsQueriesBody = document.getElementById("dns-queries-body");

        dnsQueriesBody.innerHTML = "";

        const dnsQueries = report.sampleDNSQueries || [];

        if (dnsQueries.length === 0) {
            dnsQueriesBody.innerHTML = `
                <tr>
                    <td>No DNS queries found.</td>
                </tr>
            `;
        } else {
            dnsQueries.forEach((query) => {
                const row = document.createElement("tr");

                row.innerHTML = `
                    <td>${query}</td>
                `;

                dnsQueriesBody.appendChild(row);
            });
        }

        const checksList = document.getElementById("things-worth-checking-list");
        const nextStepsList = document.getElementById("suggested-next-steps-list");

        const checks = [];
        const nextSteps = [];

        if (report.dnsRequests > 0 && report.dnsResponses === 0) {
            checks.push("DNS requests were found, but no responses were seen.");
            nextSteps.push("Check whether DNS resolution was failing during the capture.");
        }

        if (report.topConversations && report.topConversations.length > 0) {
            const topConversation = report.topConversations[0];

            checks.push(
                `Most traffic was between ${topConversation.source} and ${topConversation.destination}.`
            );

            nextSteps.push("Inspect the top conversation more closely in Wireshark.");
        }

        if (report.issuesFound === 0) {
            checks.push("No obvious issues were detected from the basic checks.");
            nextSteps.push("Review the protocol breakdown and DNS queries for extra context.");
        }

        checksList.innerHTML = checks
            .map((check) => `<li>${check}</li>`)
            .join("");

        nextStepsList.innerHTML = nextSteps
            .map((step) => `<li>${step}</li>`)
            .join("");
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