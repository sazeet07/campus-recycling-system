
// ==========================================
// CAMPUS RECYCLING SYSTEM
// Dashboard JavaScript
// ==========================================

// Simulated recycling bin data

let bins = [
    {
        id: "BIN-001",
        location: "Library Building",
        category: "Plastic",
        fill: 35,
        source: "Demo Sensor"
    },
    {
        id: "BIN-002",
        location: "Student Cafeteria",
        category: "Paper",
        fill: 58,
        source: "Simulation"
    },
    {
        id: "BIN-003",
        location: "Main Entrance",
        category: "Aluminium",
        fill: 82,
        source: "Simulation"
    },
    {
        id: "BIN-004",
        location: "Science Building",
        category: "Plastic",
        fill: 67,
        source: "Simulation"
    },
    {
        id: "BIN-005",
        location: "Sports Centre",
        category: "Paper",
        fill: 25,
        source: "Simulation"
    }
];

let fillChart = null;
let html5QrCode = null;


// ==========================================
// 1. DETERMINE BIN STATUS
// ==========================================

function getBinStatus(fill) {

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

        const status = getBinStatus(bin.fill);
        const row = document.createElement("tr");

        row.innerHTML = `
            <td><strong>${bin.id}</strong></td>
            <td>${bin.location}</td>
            <td>${bin.category}</td>

            <td>
                <div class="d-flex align-items-center gap-2">
                    <div class="progress flex-grow-1">
                        <div
                            class="progress-bar"
                            role="progressbar"
                            style="width: ${bin.fill}%; background-color: ${status.color};"
                            aria-valuenow="${bin.fill}"
                            aria-valuemin="0"
                            aria-valuemax="100">
                        </div>
                    </div>
                    <strong>${bin.fill}%</strong>
                </div>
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

    const totalFill = bins.reduce(
        (sum, bin) => sum + bin.fill,
        0
    );

    const average = total > 0
        ? Math.round(totalFill / total)
        : 0;

    const fullBins = bins.filter(
        bin => bin.fill >= 80
    ).length;

    document.getElementById("totalBins").textContent = total;
    document.getElementById("averageFill").textContent = average + "%";
    document.getElementById("fullBins").textContent = fullBins;
    document.getElementById("alertCount").textContent = fullBins;
}


// ==========================================
// 4. DISPLAY OVERFLOW ALERTS
// ==========================================

function displayAlerts() {

    const alertList = document.getElementById("alertList");

    if (!alertList) return;

    const fullBins = bins.filter(
        bin => bin.fill >= 80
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
// 5. CREATE CHART.JS GRAPH
// ==========================================

function createFillChart() {

    const canvas = document.getElementById("fillChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (fillChart) {
        fillChart.destroy();
    }

    fillChart = new Chart(canvas, {

        type: "bar",

        data: {
            labels: bins.map(bin => bin.id),

            datasets: [{
                label: "Bin Fill Level (%)",
                data: bins.map(bin => bin.fill),

                backgroundColor: bins.map(bin => {
                    return getBinStatus(bin.fill).color;
                }),

                borderRadius: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,

                    title: {
                        display: true,
                        text: "Fill Level (%)"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Recycling Bin"
                    }
                }
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return "Fill Level: " +
                                context.parsed.y + "%";
                        }
                    }
                }
            }
        }
    });
}


// ==========================================
// 6. GENERATE QR CODE
// ==========================================

function generateQR() {

    const selectedBin =
        document.getElementById("qrBinSelect").value;

    const qrContainer =
        document.getElementById("qrcode");

    qrContainer.innerHTML = "";

    if (typeof QRCode === "undefined") {
        alert("QR code library could not be loaded.");
        return;
    }

    const qrData =
        window.location.origin +
        "/report?bin=" +
        encodeURIComponent(selectedBin);

    new QRCode(qrContainer, {
        text: qrData,
        width: 180,
        height: 180,
        colorDark: "#123d2b",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
    });
}


// ==========================================
// 7. START QR CODE SCANNER
// ==========================================

async function startScanner() {

    const result = document.getElementById("scanResult");

    if (typeof Html5Qrcode === "undefined") {
        result.textContent = "QR scanner library could not be loaded.";
        return;
    }

    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode("reader");
    }

    try {

        await html5QrCode.start(
            { facingMode: "environment" },

            {
                fps: 10,
                qrbox: {
                    width: 250,
                    height: 250
                }
            },

            (decodedText) => {

                result.textContent =
                    "Scanned successfully: " + decodedText;

                stopScanner();
            },

            () => {
                // Ignore unsuccessful scan attempts.
            }
        );

    } catch (error) {

        result.textContent =
            "Unable to start camera: " + error;
    }
}


// ==========================================
// 8. STOP QR CODE SCANNER
// ==========================================

async function stopScanner() {

    if (html5QrCode && html5QrCode.isScanning) {

        try {

            await html5QrCode.stop();

            document.getElementById("scanResult").textContent =
                "Scanner stopped.";

        } catch (error) {

            console.error("Scanner stop error:", error);
        }
    }
}


// ==========================================
// 9. SIMULATE SENSOR READINGS
// ==========================================

function simulateSensorReadings() {

    bins.forEach(bin => {

        const change = Math.floor(
            Math.random() * 9
        ) - 3;

        bin.fill = Math.max(
            0,
            Math.min(100, bin.fill + change)
        );

        bin.source = bin.id === "BIN-001"
            ? "Demo Sensor"
            : "Simulation";
    });

    refreshDashboard();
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

    const tableBody =
        document.getElementById("reportsTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr>
            <td colspan="6">Loading reports...</td>
        </tr>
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

    loadReports();

    // Update simulated readings every 30 seconds.
    setInterval(simulateSensorReadings, 30000);

});
