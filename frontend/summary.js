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
    const timelineTab = document.querySelector(
        'a[href="/frontend/timeline.html"]'
    );

    if (timelineTab && reportId) {
        timelineTab.href =
            `/frontend/timeline.html?id=${encodeURIComponent(reportId)}`;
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

    summaryOutput.innerHTML = html;
    lucide.createIcons();
}
});