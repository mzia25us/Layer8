const savedReport = localStorage.getItem("layer8-latest-report");

if (savedReport) {
    const report = JSON.parse(savedReport);

    document.getElementById("report-name").textContent = report.filename;
    document.getElementById("report-date").textContent = report.createdAt;
    document.getElementById("summary-output").textContent = report.summary;
}