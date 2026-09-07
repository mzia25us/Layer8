document.addEventListener("DOMContentLoaded", async () => { 
    const reportsBody = document.getElementById("reports-body");

    try {
        const response = await fetch("/reports");

        if (!response.ok) {
            throw new Error("Could not load reports.");
        }

        const reports = await response.json();

        for (const report of reports) {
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

        if (reports.length === 0) {
            showMessage("No saved reports yet.");
        }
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