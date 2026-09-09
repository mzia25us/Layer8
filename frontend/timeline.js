document.addEventListener("DOMContentLoaded", async () => {
    const status = document.getElementById("timeline-status");
    const container = document.getElementById("timeline-chart-container");
    const canvas = document.getElementById("timeline-chart");
    const sidebarToggle = document.getElementById("sidebar-toggle");

    if (window.lucide) {
        lucide.createIcons();
    }

    sidebarToggle.setAttribute(
        "aria-expanded",
        String(!document.body.classList.contains("sidebar-hidden"))
    );

    sidebarToggle.addEventListener("click", () => {
        const hidden = document.body.classList.toggle("sidebar-hidden");
        sidebarToggle.setAttribute("aria-expanded", String(!hidden));
    });

    const params = new URLSearchParams(window.location.search);
    const reportId = params.get("id");

    if (!reportId) {
        status.textContent = "Open a report to view its timeline.";
        return;
    }

    // Keep the same report selected when switching tabs.
    document.querySelectorAll(".report-tab").forEach((tab) => {
        const url = new URL(tab.href);
        url.searchParams.set("id", reportId);
        tab.href = url.href;
    });

    try {
        const response = await fetch(
            `/reports/${encodeURIComponent(reportId)}`
        );

        if (!response.ok) {
            throw new Error("Could not load this report.");
        }

        const report = await response.json();
        const timeline = report.timeline;

        document.getElementById("timeline-filename").textContent =
            report.filename;

        document.getElementById("timeline-total").textContent =
            report.total_packets.toLocaleString();

        if (!timeline) {
            status.textContent =
                "This saved report has no timeline data. Analyse the original capture again to generate it.";
            return;
        }

        document.getElementById("timeline-duration").textContent =
            `${timeline.duration_seconds.toFixed(2)} seconds`;

        document.getElementById("timeline-interval").textContent =
            `${timeline.interval_seconds} second(s)`;

        if (timeline.points.length === 0) {
            status.textContent = "This capture contains no packets to plot.";
            return;
        }

        if (!window.Chart) {
            throw new Error("The chart library could not load. Please refresh.");
        }

        container.hidden = false;

        new Chart(canvas, {
            type: "line",
            data: {
                datasets: [{
                    label: "Packets",
                    data: timeline.points.map((point) => ({
                        x: point.elapsed_seconds,
                        y: point.packet_count
                    })),
                    borderColor: "#526f60",
                    backgroundColor: "rgba(158, 178, 159, 0.25)",
                    borderWidth: 2,
                    fill: true,
                    tension: 0,
                    pointRadius: timeline.points.length === 1 ? 4 : 0,
                    pointHoverRadius: 5,
                    pointBackgroundColor: "#526f60"
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: "nearest",
                    axis: "x",
                    intersect: false
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: "#34453d",
                        padding: 12,
                        callbacks: {
                            title: (items) =>
                                `Interval starting at ${items[0].parsed.x}s`,
                            label: (item) =>
                                `${item.parsed.y} packets`
                        }
                    }
                },
                scales: {
                    x: {
                        type: "linear",
                        title: {
                            display: true,
                            text: "Seconds since capture start"
                        },
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: `Packets per ${timeline.interval_seconds}-second interval`
                        },
                        ticks: {
                            precision: 0
                        },
                        grid: {
                            color: "rgba(82, 111, 96, 0.12)"
                        }
                    }
                }
            }
        });

        status.textContent = "";
    } catch (error) {
        console.error("Timeline error:", error);
        container.hidden = true;
        status.textContent = error.message;
    }
});