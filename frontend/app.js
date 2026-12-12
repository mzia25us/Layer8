console.log("Layer8 app.js has loaded");

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();

    const fileInput = document.getElementById("pcap-file");
    const analyseButton = document.getElementById("analyse-button");
    const statusMessage = document.getElementById("status-message");
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    const landingView = document.getElementById("landing-view");
    const continueCard = document.getElementById("continue-card");
    const continueButton = document.getElementById("continue-button");
    const continueDetails = document.getElementById("continue-details");

    const latestReportKey = "layer8-latest-report";

    let latestReport = null;

    if (
        !fileInput ||
        !analyseButton ||
        !statusMessage ||
        !sidebarToggle ||
        !sidebar ||
        !landingView ||
        !continueCard ||
        !continueButton ||
        !continueDetails
    ) {
        console.error("Layer8 could not find one or more HTML elements.");
        return;
    }

    const savedReport = localStorage.getItem(latestReportKey);

    if (savedReport) {
        const report = JSON.parse(savedReport);

        continueDetails.textContent =
            `${report.filename} • ${report.totalPackets} packets • ${report.createdAt}`;

        continueCard.hidden = false;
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

    analyseButton.addEventListener("click", async () => {
        console.log("Analyse button was clicked");

        const selectedFile = fileInput.files[0];

        if (!selectedFile) {
            statusMessage.textContent = "Please choose a .pcap file first.";
            return;
        }

        const formData = new FormData();
        formData.append("file", selectedFile);

        analyseButton.disabled = true;
        statusMessage.textContent =
            `Layer8 is currently analysing ${selectedFile.name}. This may take a moment...`;
        latestReport = null;

        try {
            console.log("Sending PCAP file to Python...");

            const response = await fetch("/analyse", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Analysis failed.");
            }

            const report = {
                filename: selectedFile.name,
                totalPackets: data.total_packets,
                protocolBreakdown: data.protocol_breakdown,
                summary: data.summary,
                dnsRequests: data.dns_requests,
                dnsResponses: data.dns_responses,
                sampleDnsQueries: data.sample_dns_queries,
                issuesFound: data.issues_found,
                topConversations: data.top_conversations,
                createdAt: new Date().toLocaleString()
            };

            localStorage.setItem(
                latestReportKey,
                JSON.stringify(report)
            );

            window.location.href = `/frontend/summary.html?id=${data.report_id}`;
            return;

        } catch (error) {
            console.error("Layer8 error:", error);

            statusMessage.textContent =
                "Something went wrong: " + error.message;

        } finally {
            analyseButton.disabled = false;
        }
    });
});