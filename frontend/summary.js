console.log("summary.js file is loading");

document.addEventListener("DOMContentLoaded", () => {

    lucide.createIcons();

    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    const summaryOutput = document.getElementById("summary-output");
    const downloadReportButton = document.getElementById("download-report-button");

    let currentReport = null;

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
    if (reportId) {
        document.querySelectorAll(".report-tab").forEach((tab) => {
            const url = new URL(tab.href);
            url.searchParams.set("id", reportId);
            tab.href = url.href;
        });
    }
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
            currentReport = report;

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
    const summaryOutput = document.getElementById("summary-output");

    const icons = {
        "Quick Summary": "sparkles",
        "What Was Detected": "search",
        "Why It Matters": "leaf",
        "Things Worth Checking": "shield-check",
        "Suggested Next Steps": "sprout"
    };

    const cleanText = summaryText
        .replace(/\*\*/g, "")
        .replace(/\r/g, "")
        .trim();

    /*const sectionPattern =
        /(Quick Summary|What was detected|Why it matters|Things worth checking|Suggested next steps)/gi;

    const parts = cleanText
        .split(sectionPattern)
        .map((part) => part.trim())
        .filter(Boolean);
    */
    const sectionPattern =
        /^[ \t]*(?:\d+[.)][ \t]*)?(Quick summary|What was detected|Why it matters|Things worth checking|Suggested next steps)[ \t]*:?[ \t]*$/gim;

    const headings = [...cleanText.matchAll(sectionPattern)];

    // Build heading/body pairs, skipping any introduction before them.
    const parts = headings.flatMap((heading, index) => {
        const bodyStart = heading.index + heading[0].length;
        const bodyEnd = headings[index + 1]?.index ?? cleanText.length;

        return [
            heading[1].trim(),
            cleanText.slice(bodyStart, bodyEnd).trim()
        ];
});   
    let html = "";

    for (let i = 0; i < parts.length; i += 2) {
        const title = parts[i];
        const body = parts[i + 1] || "";
        const normalTitle = title
            .toLowerCase()
            .replace(/\b\w/g, (letter) => letter.toUpperCase());

        const bodyLines = body
            .split("\n")
            .map((line) => line.trim())

            .filter(Boolean);

        let bodyHtml = "";
        let listIsOpen = false;

        bodyLines.forEach((line) => {
            const isBullet = line.startsWith("*") || line.startsWith("-");

            if (isBullet) {
                if (!listIsOpen) {
                    bodyHtml += "<ul>";
                    listIsOpen = true;
                }

                bodyHtml += `<li>${line.replace(/^[-*]\s*/, "")}</li>`;
                return;
            }

            if (listIsOpen) {
                bodyHtml += "</ul>";
                listIsOpen = false;
            }

            bodyHtml += `<p>${line}</p>`;
        });

        if (listIsOpen) {
            bodyHtml += "</ul>";
        }

        html += `
            <article class="summary-section">
                <div class="section-icon">
                    <i data-lucide="${icons[normalTitle] || "circle"}"></i>
                </div>

                <div class="summary-section-content">
                    <h2>${normalTitle}</h2>
                    ${bodyHtml}
                </div>
            </article>
        `;
    }

    downloadReportButton.addEventListener("click", () => {
        if (!currentReport) {
            console.error("No report loaded.");
            return;
        }
        if (!window.jspdf) {
            console.error("jsPDF library missing.");
            return;
        }
        
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();
        
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 16;
        const textWidth = pageWidth - margin * 2;
        
        let y = 18;
        
        function checkPageBreak() {
            if (y > 280) {
                pdf.addPage();
                y = 18;
            }
        }
        
        function addSection(title) {
            checkPageBreak();
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(14);
            pdf.text(title, margin, y);
            y += 8;
            
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(11);
        }
        
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(22);
        pdf.text("Layer8 PCAP Analysis Report", margin, y);
        
        y += 12;
        
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(11);
        
        pdf.text(
            `Generated: ${currentReport.created_at}`,
            margin,
            
            y
        );
        
        y += 7;
        
        pdf.text(
            `File analysed: ${currentReport.filename}`,
            margin,
            y
        );
        
        y += 7;
        
        pdf.text(
            `Packets found: ${currentReport.total_packets}`,
            margin,
            y
        );
        
        y += 12;
        
        addSection("Protocol Breakdown");
        
        const protocols = currentReport.protocol_breakdown;
        
        if (protocols && Object.keys(protocols).length > 0) {
            
            Object.entries(protocols).forEach(([protocol, count]) => {
                checkPageBreak();
                
                pdf.text(
                    `${protocol}: ${count}`,
                    margin,
                    y
                );
                
                y += 6;
            });
        } else {
            pdf.text(
                "No protocol breakdown available.",
                margin,
                y
            );
            y += 6;
        }
        y += 8;
        
        addSection("DNS Activity");
        
        pdf.text(
            `DNS Requests: ${currentReport.dns_requests}`,
            margin,
            y
        );
        
        y += 6;
        
        pdf.text(
            `DNS Responses: ${currentReport.dns_responses}`,
            margin,
            y
        );
        
        y += 10;
        
        if (
            currentReport.sample_dns_queries &&
            currentReport.sample_dns_queries.length > 0
        ) {
            addSection("Sample DNS Queries");
            
            currentReport.sample_dns_queries.forEach((query) => {
                checkPageBreak();
                pdf.text(
                    `• ${query}`,
                    margin,
                    y
                );
                
                y += 6;
            
            });
            
            y += 4;
        }
        
        addSection("Top Conversations");
        
        if (
            
            currentReport.top_conversations &&
            currentReport.top_conversations.length > 0
        
        ) {
            
            currentReport.top_conversations.forEach((conversation) => {
                checkPageBreak();
                pdf.text(
                    `${conversation.source} -> ${conversation.destination} (${conversation.packet_count} packets)`,
                    margin,
                    y
                );
                
                y += 6;
            });
        } else {
            pdf.text(
                "No conversation data available.",
                margin,
                y
            );
            
            y += 6;
        }
        
        y += 8;
        
        addSection("Issues Found");
        
        pdf.text(
            `${currentReport.issues_found}`,
            margin,
            y
        );
        
        y += 12;
        
        addSection("Layer8 Summary");
        
        const summaryLines = pdf.splitTextToSize(
            
            currentReport.summary,
            textWidth
        );
        
        summaryLines.forEach((line) => {
            checkPageBreak();
            
            pdf.text(
                line,
                margin,
                y
            );
            
            y += 6;
        });
        pdf.save("layer8-pcap-analysis-report.pdf");
    });
    ``


    summaryOutput.innerHTML = html;
    lucide.createIcons();
}
});