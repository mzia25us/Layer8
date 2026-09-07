document.addEventListener("DOMContentLoaded", async () => { 
    const reportsBody = document.getElementById("reports-body");
    const searchInput = document.getElementById("report-search");
    const sidebarToggle = document.getElementById("sidebar-toggle");

    sidebarToggle.addEventListener("click", () => {
        const isHidden = document.body.classList.toggle("sidebar-hidden");

        sidebarToggle.setAttribute(
            "aria-expanded",
            String(!isHidden)
        );
    });

    if (window.lucide) {
        lucide.createIcons();
    }

    try {
        const response = await fetch("/reports");

        if (!response.ok) {
            throw new Error("Could not load reports.");
        }

        const reports = await response.json();

        function renderReports(reportsToShow) {
            reportsBody.replaceChildren();

            for (const report of reportsToShow) {
                const row = document.createElement("tr");

                for (const value of [
                    report.filename,
                    report.created_at,
                    report.total_packets
                ]) {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                }

                const actionCell = document.createElement("td");
                const link = document.createElement("a");

                link.textContent = "Open report";
                link.href = `/frontend/summary.html?id=${report.id}`;

                actionCell.appendChild(link);
                row.appendChild(actionCell);
                reportsBody.appendChild(row);
            }
        }

        function applySearch() {
            const searchTerm = searchInput.value.trim().toLowerCase();

            const matchingReports = reports.filter((report) => {
                return report.filename.toLowerCase().includes(searchTerm);
            });

            renderReports(matchingReports);

            if (reports.length === 0) {
                showMessage("No saved reports yet.");
            } else if (matchingReports.length === 0) {
                showMessage("No reports match this filename.");
            }
        }

        searchInput.addEventListener("input", applySearch);

        applySearch();

    } catch (error) {
        console.error(error);
        showMessage("Could not load reports. Please refresh to try again.");
    }

    function showMessage(message) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = message;

        row.appendChild(cell);
        reportsBody.replaceChildren(row);
    }
});