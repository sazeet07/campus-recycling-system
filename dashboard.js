
// ==========================================
// CAMPUS RECYCLING SYSTEM
// Dashboard JavaScript - Database Connected
// ==========================================

// Bin information. Fill levels are loaded from the Flask database.
const bins = [
    { id: "BIN-001", location: "Library Building", category: "Plastic", fill: null, source: "Awaiting reading" },
    { id: "BIN-002", location: "Student Cafeteria", category: "Paper", fill: null, source: "Awaiting reading" },
    { id: "BIN-003", location: "Main Entrance", category: "Aluminium", fill: null, source: "Awaiting reading" },
    { id: "BIN-004", location: "Science Building", category: "Plastic", fill: null, source: "Awaiting reading" },
    { id: "BIN-005", location: "Sports Centre", category: "Paper", fill: null, source: "Awaiting reading" }
];

let fillChart = null;
let html5QrCode = null;

// ==========================================
// 1. DETERMINE BIN STATUS
// ==========================================

function getBinStatus(fill) {
    if (!Number.isFinite(Number(fill))) {
        return {
            name: "No Reading",
            className: "status-normal",
            color: "#999999"
        };
    }

    if (fill >= 80) {
        return {
            name: "Collection Required",
            className: "status-full",
            color: "#dc5148"
        };
    }

    if (fill >= 60) {
        return {
            name: "Warning",
            className: "status-warning",
            color: "#e5a52d"
        };
    }

    return {
        name: "Normal",
        className: "status-normal",
        color: "#28a45b"
    };
}

// ==========================================
// 2. DISPLAY BIN INFORMATION
// ==========================================

function displayBins() {
    const tableBody = document.getElementById("binTableBody");
    if (!tableBody) return;

    tableBody.innerHTML = "";

    bins.forEach(bin => {
        const hasReading = Number.isFinite(bin.fill);
        const status = getBinStatus(bin.fill);
        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>${bin.id}</strong></td>
            <td>${bin.location}</td>
            <td>${bin.category}</td>
            <td>
                ${
                    hasReading
                    ? `<div class="d-flex align-items-center gap-2">
                        <div class="progress flex-grow-1">
                            <div class="progress-bar"
                                role="progressbar"
                                style="width: ${bin.fill}%; background-color: ${status.color};"
                                aria-valuenow="${bin.fill}"
                                aria-valuemin="0"
                                aria-valuemax="100">
                            </div>
                        </div>
                        <strong>${bin.fill}%</strong>
                    </div>`
                    : `<span class="text-muted">No reading</span>`
                }
            </td>
            <td>
                <span class="status-badge ${status.className}">
                    ${status.name}
                </span>
            </td>
            <td>${bin.source}</td>
        `;

        tableBody.appendChild(row);
    });
}

// ==========================================
// 3. UPDATE SUMMARY CARDS
// ==========================================

function updateSummary() {
    const total = bins.length;

    const availableBins = bins.filter(
        bin => Number.isFinite(bin.fill)
    );

    const totalFill = availableBins.reduce(
        (sum, bin) => sum + bin.fill, 0
    );

    const average = availableBins.length > 0
        ? Math.round(totalFill / availableBins.length)
        : null;

    const fullBins = bins.filter(
        bin => Number.isFinite(bin.fill) && bin.fill >= 80
    ).length;

    const totalElement = document.getElementById("totalBins");
    const averageElement = document.getElementById("averageFill");
    const fullElement = document.getElementById("fullBins");
    const alertElement = document.getElementById("alertCount");

    if (totalElement) totalElement.textContent = total;
    if (averageElement) {
        averageElement.textContent = average === null ? "—" : average + "%";
    }
    if (fullElement) fullElement.textContent = fullBins;
    if (alertElement) alertElement.textContent = fullBins;
}

// ==========================================
// 4. DISPLAY OVERFLOW ALERTS
// ==========================================

function displayAlerts() {
    const alertList = document.getElementById("alertList");
    if (!alertList) return;

    const fullBins = bins.filter(
        bin => Number.isFinite(bin.fill) && bin.fill >= 80
    );

    alertList.innerHTML = "";

    if (fullBins.length === 0) {
        alertList.innerHTML = "<p>No active overflow alerts.</p>";
        return;
    }

    fullBins.forEach(bin => {
        const alert = document.createElement("div");
        alert.className = "alert-item";

        alert.innerHTML = `
            <strong>Overflow Alert: ${bin.id}</strong>
            <span>
                ${bin.location} has reached ${bin.fill}% capacity.
                Collection is required.
            </span>
        `;

        alertList.appendChild(alert);
    });
}

// ==========================================
// 5. CREATE FILL-LEVEL CHART
// ==========================================

function createFillChart() {
    const canvas = document.getElementById("fillChart");
    if (!canvas || typeof Chart === "undefined") return;

    const chartContainer = canvas.parentElement;

    const oldMessage = chartContainer.querySelector("#chartNoData");
    if (oldMessage) oldMessage.remove();

    if (fillChart) {
        fillChart.destroy();
        fillChart = null;
    }

    const validBins = bins.filter(bin =>
        Number.isFinite(bin.fill) &&
        bin.fill >= 0 &&
        bin.fill <= 100
    );

    if (validBins.length === 0) {
        const message = document.createElement("p");
        message.id = "chartNoData";
        message.className = "text-center text-muted p-4";
        message.textContent = "No database readings are available yet.";
        chartContainer.appendChild(message);
        return;
    }

    const thresholdLine = {
        id: "thresholdLine",

        afterDraw(chart) {
            const yAxis = chart.scales.y;
            const xAxis = chart.scales.x;

            if (!yAxis || !xAxis) return;

            const yPosition = yAxis.getPixelForValue(80);
            const ctx = chart.ctx;

            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([6, 5]);
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#dc5148";

            ctx.moveTo(xAxis.left, yPosition);
            ctx.lineTo(xAxis.right, yPosition);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.fillStyle = "#dc5148";
            ctx.font = "12px Arial";
            ctx.fillText(
                "80% Collection Threshold",
                xAxis.left + 5,
                yPosition - 7
            );

            ctx.restore();
        }
    };

    fillChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: validBins.map(bin =>
                bin.id + " - " + bin.location
            ),

            datasets: [{
                label: "Bin Fill Level (%)",

                data: validBins.map(bin => bin.fill),

                backgroundColor: validBins.map(bin =>
                    getBinStatus(bin.fill).color
                ),

                borderColor: validBins.map(bin =>
                    getBinStatus(bin.fill).color
                ),

                borderWidth: 1,
                borderRadius: 7,
                maxBarThickness: 65
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    min: 0,
                    max: 100,

                    title: {
                        display: true,
                        text: "Fill Level (%)"
                    },

                    ticks: {
                        callback: value => value + "%"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Recycling Bins"
                    },

                    ticks: {
                        autoSkip: false,
                        maxRotation: 35,
                        minRotation: 0
                    }
                }
            },

            plugins: {
                legend: {
                    display: true
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const bin = validBins[context.dataIndex];

                            return [
                                "Fill Level: " + context.parsed.y + "%",
                                "Location: " + bin.location,
                                "Status: " + getBinStatus(bin.fill).name,
                                "Source: " + bin.source
                            ];
                        }
                    }
                }
            }
        },

        plugins: [thresholdLine]
    });
}

// ==========================================
// 6. GENERATE QR CODE
// ==========================================

function generateQR() {
    const binSelect = document.getElementById("qrBinSelect");
    const qrContainer = document.getElementById("qrcode");

    if (!binSelect || !qrContainer) return;

    const selectedBin = binSelect.value;
    qrContainer.innerHTML = "";

    if (!selectedBin) {
        alert("Please select a recycling bin.");
        return;
    }

    if (typeof QRCode === "undefined") {
        alert("QR code library could not be loaded. Check your internet connection.");
        return;
    }

    const qrData = new URL("/report", window.location.origin);
    qrData.searchParams.set("bin", selectedBin);

    new QRCode(qrContainer, {
        text: qrData.toString(),
        width: 180,
        height: 180,
        colorDark: "#123d2b",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });

    const label = document.createElement("p");
    label.className = "text-center mt-2";
    label.textContent = "QR code for " + selectedBin;

    qrContainer.appendChild(label);
}

// ==========================================
// 7. START QR CODE SCANNER
// ==========================================

async function startScanner() {
    const result = document.getElementById("scanResult");
    const reader = document.getElementById("reader");

    if (!result || !reader) return;

    if (typeof Html5Qrcode === "undefined") {
        result.textContent = "QR scanner library could not be loaded.";
        return;
    }

    if (html5QrCode && html5QrCode.isScanning) {
        result.textContent = "Scanner is already running.";
        return;
    }

    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode("reader");
    }

    result.textContent = "Starting camera...";

    try {
        await html5QrCode.start(
            { facingMode: "environment" },
            {
                fps: 10,
                qrbox: { width: 250, height: 250 }
            },

            async decodedText => {
                try {
                    if (html5QrCode && html5QrCode.isScanning) {
                        await html5QrCode.stop();
                    }
                } catch (error) {
                    console.error("Scanner stop error:", error);
                }

                result.innerHTML = "";

                let binId = null;
                let reportUrl = null;

                try {
                    const scannedUrl = new URL(decodedText);
                    binId = scannedUrl.searchParams.get("bin");

                    if (
                        scannedUrl.origin === window.location.origin &&
                        scannedUrl.pathname === "/report" &&
                        binId
                    ) {
                        reportUrl = scannedUrl.toString();
                    }
                } catch (error) {
                    // QR code may contain plain text.
                }

                if (reportUrl) {
                    const message = document.createElement("p");
                    message.textContent =
                        "Scanned successfully. Bin: " + binId;

                    const link = document.createElement("a");
                    link.href = reportUrl;
                    link.textContent = " Open reporting form";
                    link.className = "btn btn-success btn-sm ms-2";

                    result.appendChild(message);
                    result.appendChild(link);
                } else {
                    result.textContent =
                        "QR code scanned, but it is not a valid recycling-bin reporting QR code: " +
                        decodedText;
                }
            },

            () => {
                // Ignore unsuccessful scan attempts.
            }
        );

        result.textContent =
            "Camera is active. Point it at a recycling-bin QR code.";

    } catch (error) {
        result.textContent =
            "Unable to start camera. Allow camera access and use the site over HTTPS. " +
            String(error);
    }
}

// ==========================================
// 8. STOP QR CODE SCANNER
// ==========================================

async function stopScanner() {
    if (html5QrCode && html5QrCode.isScanning) {
        try {
            await html5QrCode.stop();

            const result = document.getElementById("scanResult");

            if (result) {
                result.textContent = "Scanner stopped.";
            }
        } catch (error) {
            console.error("Scanner stop error:", error);
        }
    }
}

// ==========================================
// 9. LOAD BIN READINGS FROM FLASK DATABASE
// ==========================================

async function loadBinReadings() {
    try {
        const response = await fetch("/api/bin-readings", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to load bin readings.");
        }

        const data = await response.json();

        if (!data || !Array.isArray(data.readings)) {
            throw new Error("Invalid bin readings response.");
        }

        // Reset bins before applying the latest database readings.
        bins.forEach(bin => {
            bin.fill = null;
            bin.source = "Awaiting reading";
        });

        data.readings.forEach(reading => {
            const bin = bins.find(
                item => item.id === reading.bin_id
            );

            const fillLevel = Number(reading.fill_level);

            if (
                bin &&
                Number.isFinite(fillLevel) &&
                fillLevel >= 0 &&
                fillLevel <= 100
            ) {
                bin.fill = fillLevel;
                bin.source = "Database";
            }
        });

        refreshDashboard();

    } catch (error) {
        console.error("Bin readings error:", error);

        const alertList = document.getElementById("alertList");

        if (alertList) {
            alertList.textContent =
                "Unable to load database readings. Please refresh the dashboard.";
        }
    }
}

// ==========================================
// 10. REFRESH DASHBOARD
// ==========================================

function refreshDashboard() {
    displayBins();
    updateSummary();
    displayAlerts();
    createFillChart();
}

// ==========================================
// 11. LOAD REPORTS FROM FLASK API
// ==========================================

async function loadReports() {
    const tableBody = document.getElementById("reportsTableBody");
    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr><td colspan="6">Loading reports...</td></tr>
    `;

    try {
        const response = await fetch("/api/reports");

        if (!response.ok) {
            throw new Error("Unable to load reports");
        }

        const reports = await response.json();
        tableBody.innerHTML = "";

        if (!Array.isArray(reports) || reports.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 6;
            cell.textContent = "No reports submitted yet.";

            row.appendChild(cell);
            tableBody.appendChild(row);
            return;
        }

        reports.forEach(report => {
            const row = document.createElement("tr");

            const values = [
                report.id,
                report.bin_id,
                report.issue_type,
                report.description,
                report.created_at,
                report.status
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "";
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });

    } catch (error) {
        console.error("Reports loading error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    Error loading reports. Please try again.
                </td>
            </tr>
        `;
    }
}

// ==========================================
// 12. INITIALISE DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", function() {
    refreshDashboard();

    // Load saved readings and reports.
    loadBinReadings();
    loadReports();

    // Check the database for new readings every 30 seconds.
    setInterval(loadBinReadings, 30000);
});
