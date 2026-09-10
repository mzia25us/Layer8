document.addEventListener("DOMContentLoaded", async () => {
    const status = document.getElementById("timeline-status");
    const container = document.getElementById("timeline-chart-container");
    const canvas = document.getElementById("timeline-chart");
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const workspace = document.getElementById("timeline-workspace");
    const allButton = document.getElementById("view-all");
    const protocolsButton = document.getElementById("view-protocols");
    const description = document.getElementById("timeline-view-description");

    const filenameValue = document.getElementById("timeline-filename");
    const totalValue = document.getElementById("timeline-total");
    const durationValue = document.getElementById("timeline-duration");
    const intervalValue = document.getElementById("timeline-interval");

    // Check that the required Timeline HTML exists.
    if (
        !status ||
        !container ||
        !canvas ||
        !workspace ||
        !allButton ||
        !protocolsButton ||
        !description ||
        !filenameValue ||
        !totalValue ||
        !durationValue ||
        !intervalValue
    ) {
        console.error("Timeline could not find one or more HTML elements.");

        if (status) {
            status.textContent =
                "The Timeline page is missing required HTML elements.";
        }

        return;
    }

    workspace.hidden = true;
    container.hidden = true;

    if (window.lucide) {
        lucide.createIcons();
    }

    // Sidebar controls.
    if (sidebarToggle) {
        sidebarToggle.setAttribute(
            "aria-expanded",
            String(!document.body.classList.contains("sidebar-hidden"))
        );

        sidebarToggle.addEventListener("click", () => {
            const hidden = document.body.classList.toggle("sidebar-hidden");

            sidebarToggle.setAttribute(
                "aria-expanded",
                String(!hidden)
            );
        });
    }

    // Read the selected report ID.
    const params = new URLSearchParams(window.location.search);
    const reportId = params.get("id");

    if (!reportId) {
        filenameValue.textContent = "No report selected.";
        status.textContent = "Open a report to view its timeline.";
        return;
    }

    // Preserve the report ID when switching tabs.
    document.querySelectorAll(".report-tab").forEach((tab) => {
        const url = new URL(tab.href);
        url.searchParams.set("id", reportId);
        tab.href = url.href;
    });

    let chart = null;

    try {
        status.textContent = "Loading timeline...";

        const response = await fetch(
            `/reports/${encodeURIComponent(reportId)}`
        );

        if (!response.ok) {
            throw new Error("Could not load this report.");
        }

        const report = await response.json();
        const timeline = report.timeline;

        filenameValue.textContent = report.filename;
        totalValue.textContent = report.total_packets.toLocaleString();

        if (!timeline) {
            status.textContent =
                "This saved report has no timeline data. Analyse the original capture again to generate it.";
            return;
        }

        durationValue.textContent =
            `${timeline.duration_seconds.toFixed(2)} seconds`;

        intervalValue.textContent =
            `${timeline.interval_seconds} ${
                timeline.interval_seconds === 1 ? "second" : "seconds"
            }`;

        if (!Array.isArray(timeline.points)) {
            throw new Error("This report contains invalid timeline data.");
        }

        if (timeline.points.length === 0) {
            status.textContent = "This capture contains no packets to plot.";
            return;
        }

        if (!window.Chart) {
            throw new Error(
                "The chart library could not load. Please refresh."
            );
        }

        // Dataset for the All traffic view.
        const allDatasets = [{
            label: "All traffic",
            data: timeline.points.map((point) => ({
                x: point.elapsed_seconds,
                y: point.packet_count
            })),
            borderColor: "#526F60",
            backgroundColor: "rgba(158, 178, 159, 0.25)",
            pointBackgroundColor: "#526F60",
            borderWidth: 2,
            fill: true,
            tension: 0,
            pointRadius: timeline.points.length === 1 ? 4 : 0,
            pointHoverRadius: 5
        }];

        // Colours and line patterns for protocol datasets.
        const protocolStyles = {
            TCP: {
                color: "#526F60",
                dash: []
            },
            UDP: {
                color: "#6F8790",
                dash: [8, 4]
            },
            DNS: {
                color: "#B86F52",
                dash: [3, 3]
            },
            ARP: {
                color: "#858047",
                dash: [10, 3, 2, 3]
            },
            ICMP: {
                color: "#896B82",
                dash: [12, 5]
            }
        };

        const hasProtocolData = timeline.points.every(
            (point) => point.protocols != null
        );

        // Include only protocols detected in this capture.
        const protocolDatasets = hasProtocolData
            ? Object.entries(protocolStyles)
                .filter(([name]) =>
                    timeline.points.some(
                        (point) => (point.protocols[name] ?? 0) > 0
                    )
                )
                .map(([name, style]) => ({
                    label: name,
                    data: timeline.points.map((point) => ({
                        x: point.elapsed_seconds,
                        y: point.protocols[name] ?? 0
                    })),
                    borderColor: style.color,
                    backgroundColor: style.color,
                    pointBackgroundColor: style.color,
                    borderDash: style.dash,
                    borderWidth: 2,
                    fill: false,
                    tension: 0,
                    pointRadius: timeline.points.length === 1 ? 4 : 0,
                    pointHoverRadius: 5
                }))
            : [];

        protocolsButton.disabled = protocolDatasets.length === 0;

        let allDescription =
            "Total captured packets in each time interval.";

        if (!hasProtocolData) {
            allDescription +=
                " Protocol detail was not saved for this report.";
        } else if (protocolDatasets.length === 0) {
            allDescription +=
                " None of the supported protocols were detected.";
        }

        description.textContent = allDescription;
        allButton.setAttribute("aria-pressed", "true");
        protocolsButton.setAttribute("aria-pressed", "false");

        // Reveal the chart's container before creating the chart.
        workspace.hidden = false;
        container.hidden = false;

        chart = new Chart(canvas, {
            type: "line",
            data: {
                datasets: allDatasets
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
                        backgroundColor: "#34453D",
                        padding: 12,
                        callbacks: {
                            title: (items) =>
                                `Interval starting at ${items[0].parsed.x}s`,
                            label: (item) =>
                                `${item.dataset.label}: ${item.parsed.y} packets`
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
                        stacked: false,
                        title: {
                            display: true,
                            text:
                                `Packets per ${timeline.interval_seconds}-second interval`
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

        // Switch the existing chart between its two views.
        function switchView(showProtocols) {
            if (showProtocols && protocolDatasets.length === 0) {
                return;
            }

            chart.data.datasets = showProtocols
                ? protocolDatasets
                : allDatasets;

            chart.options.plugins.legend.display = showProtocols;

            chart.options.interaction.mode = showProtocols
                ? "index"
                : "nearest";

            allButton.setAttribute(
                "aria-pressed",
                String(!showProtocols)
            );

            protocolsButton.setAttribute(
                "aria-pressed",
                String(showProtocols)
            );

            description.textContent = showProtocols
                ? "Click a legend label to hide or show a protocol. Protocol counts can overlap: DNS packets may also count as UDP or TCP."
                : allDescription;

            canvas.setAttribute(
                "aria-label",
                showProtocols
                    ? "Protocol packet counts over time"
                    : "Total packet counts over time"
            );

            chart.update();
        }

        allButton.addEventListener("click", () => {
            switchView(false);
        });

        protocolsButton.addEventListener("click", () => {
            switchView(true);
        });

        status.textContent = "";
    } catch (error) {
        console.error("Timeline error:", error);

        if (chart) {
            chart.destroy();
        }

        workspace.hidden = true;
        container.hidden = true;
        status.textContent = error.message;
    }
});