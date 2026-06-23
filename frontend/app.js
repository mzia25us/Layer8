console.log("Layer8 app.js has loaded");

document.addEventListener("DOMContentLoaded", () => {
    const fileInput = document.getElementById("pcap-file");
    const analyseButton = document.getElementById("analyse-button");
    const statusMessage = document.getElementById("status-message");
    const resultsSection = document.getElementById("results-section");
    const summaryOutput = document.getElementById("summary-output");
    const packetCount = document.getElementById("packet-count");
    const packetStat = document.getElementById("packet-stat");
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const sidebar = document.querySelector(".sidebar");
    
    // Helps us spot incorrect IDs in the HTML
    if (
        !fileInput ||
        !analyseButton ||
        !statusMessage ||
        !resultsSection ||
        !summaryOutput ||
        !packetCount ||
        !packetStat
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
            ? "panel-left-open"
            : "panel-left-close";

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
});