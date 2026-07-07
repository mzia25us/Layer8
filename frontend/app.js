console.log("Layer8 app.js has loaded");

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();

    const fileInput = document.getElementById("pcap-file");
    const analyseButton = document.getElementById("analyse-button");
    const statusMessage = document.getElementById("status-message");
    const resultsSection = document.getElementById("results-section");
    const summaryOutput = document.getElementById("summary-output");
    const packetCount = document.getElementById("packet-count");
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    const downloadReportButton = document.getElementById("download-report-button");

    const landingView = document.getElementById("landing-view");
    const analyseAnotherButton = document.getElementById("analyse-another-button");
    const continueCard = document.getElementById("continue-card");
    const continueButton = document.getElementById("continue-button");
    const continueDetails = document.getElementById("continue-details");

    const latestReportKey = "layer8-latest-report";

    let latestReport = null;

    if (
        !fileInput ||
        !analyseButton ||
        !statusMessage ||
        !resultsSection ||
        !summaryOutput ||
        !packetCount ||
        !sidebarToggle ||
        !sidebar ||
        !downloadReportButton ||
        !landingView ||
        !analyseAnotherButton ||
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

    function showReport(report) {
        latestReport = report;

        packetCount.textContent =
            `Packets found: ${report.totalPackets}`;

        summaryOutput.textContent = report.summary;

        downloadReportButton.hidden = false;
        resultsSection.hidden = false;

        document.body.classList.add("report-mode");

        lucide.createIcons();
    }

    function showLandingPage() {
        document.body.classList.remove("report-mode");

        resultsSection.hidden = true;
        summaryOutput.textContent = "";
        downloadReportButton.hidden = true;
        statusMessage.textContent = "";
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

    continueButton.addEventListener("click", () => {
        const savedReport = localStorage.getItem(latestReportKey);

        if (!savedReport) {
            statusMessage.textContent = "No previous report was found.";
            return;
        }

        showReport(JSON.parse(savedReport));
        
    });

    analyseAnotherButton.addEventListener("click", () => {
        showLandingPage();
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
            "Layer8 is reading the PCAP and creating your summary...";

        summaryOutput.textContent = "";
        downloadReportButton.hidden = true;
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
            
            continueDetails.textContent =
                `${report.filename} • ${report.totalPackets} packets • ${report.createdAt}`;

            continueCard.hidden = false;

            showReport(report);

            statusMessage.textContent = "Analysis complete.";

            console.log("Layer8 analysis finished.");

        } catch (error) {
            console.error("Layer8 error:", error);

            statusMessage.textContent =
                "Something went wrong: " + error.message;

        } finally {
            analyseButton.disabled = false;
        }
    });

    downloadReportButton.addEventListener("click", () => {
        if (!latestReport) {
            statusMessage.textContent = "Please analyse a PCAP file first.";
            return;
        }

        if (!window.jspdf) {
            statusMessage.textContent =
                "PDF library is missing. Check the jsPDF script in index.html.";
            return;
        }

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();

        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 16;
        const textWidth = pageWidth - margin * 2;

        let y = 18;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(22);
        pdf.text("Layer8 PCAP Analysis Report", margin, y);

        y += 10;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(11);
        pdf.text(`Generated: ${latestReport.createdAt}`, margin, y);

        y += 7;
        pdf.text(`File analysed: ${latestReport.filename}`, margin, y);

        y += 7;
        pdf.text(`Packets found: ${latestReport.totalPackets}`, margin, y);

        y += 10;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(14);
        pdf.text("Protocol Breakdown", margin, y);

        y += 8;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(11);

        const protocols = latestReport.protocolBreakdown;

        if (protocols && Object.keys(protocols).length > 0) {
            Object.entries(protocols).forEach(([protocol, count]) => {
                if (y > 280) {
                    pdf.addPage();
                    y = 18;
                }

                pdf.text(`${protocol}: ${count}`, margin, y);
                y += 7;
            });
        } else {
            pdf.text("No protocol breakdown available.", margin, y);
            y += 7;
        }

        y += 6;

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(14);
        pdf.text("Layer8 Summary", margin, y);

        y += 8;

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(11);

        const summaryLines = pdf.splitTextToSize(
            latestReport.summary,
            textWidth
        );

        summaryLines.forEach((line) => {
            if (y > 280) {
                pdf.addPage();
                y = 18;
            }

            pdf.text(line, margin, y);
            y += 6;
        });

        pdf.save("layer8-pcap-analysis-report.pdf");
    });
});