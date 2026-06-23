console.log("Layer8 app.js has loaded");

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();

    const fileInput = document.getElementById("pcap-file");
    const analyseButton = document.getElementById("analyse-button");
    const statusMessage = document.getElementById("status-message");
    const resultsSection = document.getElementById("results-section");
    const summaryOutput = document.getElementById("summary-output");
    const packetCount = document.getElementById("packet-count");
    const packetStat = document.getElementById("packet-stat");
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    const downloadReportButton = document.getElementById("download-report-button");
    
    let latestReport = null;
    // Helps us spot incorrect IDs in the HTML
    if (
        !fileInput ||
        !analyseButton ||
        !statusMessage ||
        !resultsSection ||
        !summaryOutput ||
        !packetCount ||
        !packetStat ||
        !sidebarToggle ||
        !sidebar ||
        !downloadReportButton
    ) {
        console.error("Layer8 could not find one or more HTML elements.");
        return;
    }

    sidebarToggle.addEventListener("click", () => {
        const sidebarIsHidden = document.body.classList.toggle("sidebar-hidden");

        sidebarToggle.setAttribute(
            "aria-expanded",
            (!sidebarIsHidden).toString()

        );

        const iconName = sidebarIsHidden
            ? "columns-2"
            : "columns-2";

        sidebarToggle.innerHTML = 
            `<i data-lucide="${iconName}"></i>`; 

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
            "Layer8 is reading the PCAP and creating your summary...";
        resultsSection.hidden = true;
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

            packetCount.textContent =
                "Packets found: " + data.total_packets;

            packetStat.textContent = data.total_packets;

            summaryOutput.textContent = data.summary;

            latestReport = {
                filename: selectedFile.name,
                totalPackets: data.total_packets,
                protocolBreakdown: data.protocol_breakdown,
                summary: data.summary,
                createdAt: new Date().toLocaleString()
            };

            downloadReportButton.hidden = false;
            resultsSection.hidden = false;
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
            statusMessage.textContent = "No report available to download.";
            return;
        }

        // Support both window.jsPDF and window.jspdf (umd)
        const jsPDFCtor = window.jsPDF || (window.jspdf && window.jspdf.jsPDF);
        if (!jsPDFCtor) {
            statusMessage.textContent = "jsPDF library is not loaded.";
            return;
        }

        const pdf = new jsPDFCtor();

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
        pdf.text(`Report generated at ${latestReport.createdAt}`, margin, y);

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

        statusMessage.textContent = "PDF report downloaded.";
    });
});