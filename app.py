
from flask import (
    Flask, request, jsonify, redirect, url_for,
    render_template_string, send_file, send_from_directory,
    session
)
import sqlite3
import os
from datetime import datetime
from functools import wraps

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.path.join(BASE_DIR, "reports.db")

app.secret_key = "campus-recycling-demo-secret-key"

STAFF_USERNAME = "staff"
STAFF_PASSWORD = "Staff@12345"

VALID_STATUSES = ["Pending", "In Progress", "Resolved"]


# ------------------------------------------
# DATABASE CONNECTION
# ------------------------------------------

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def create_database():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            bin_id TEXT NOT NULL,
            issue_type TEXT NOT NULL,
            description TEXT,
            status TEXT DEFAULT 'Pending',
            created_at TEXT NOT NULL
        )
    """)

    columns = [
        row["name"]
        for row in conn.execute(
            "PRAGMA table_info(reports)"
        ).fetchall()
    ]

    if "status" not in columns:
        conn.execute("""
            ALTER TABLE reports
            ADD COLUMN status TEXT DEFAULT 'Pending'
        """)

    if "created_at" not in columns:
        conn.execute("""
            ALTER TABLE reports
            ADD COLUMN created_at TEXT
        """)

    conn.commit()
    conn.close()


# ------------------------------------------
# STAFF LOGIN PROTECTION
# ------------------------------------------

def staff_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if not session.get("staff_logged_in"):
            return redirect(url_for("staff_login"))

        return function(*args, **kwargs)

    return wrapper


# ------------------------------------------
# MAIN DASHBOARD
# ------------------------------------------

@app.route("/")
def dashboard():
    return send_file(
        os.path.join(BASE_DIR, "index.html")
    )


@app.route("/style.css")
def styles():
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/dashboard.js")
def javascript():
    return send_from_directory(BASE_DIR, "dashboard.js")


# ------------------------------------------
# STUDENT REPORTING FORM
# ------------------------------------------

@app.route("/report", methods=["GET", "POST"])
def report():

    if request.method == "POST":

        bin_id = request.form.get(
            "bin_id", ""
        ).strip()

        issue_type = request.form.get(
            "issue_type", ""
        ).strip()

        description = request.form.get(
            "description", ""
        ).strip()

        if not bin_id or not issue_type:
            return "Please select a bin and issue type.", 400

        conn = get_db()

        conn.execute("""
            INSERT INTO reports
            (bin_id, issue_type, description, status, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (
            bin_id,
            issue_type,
            description,
            "Pending",
            datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        ))

        conn.commit()
        conn.close()

        return redirect(url_for("report_done"))

    return render_template_string("""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1">

        <title>Report Bin Issue</title>

        <style>
            body {
                font-family: Arial, sans-serif;
                background: #f3f7f4;
                padding: 30px 15px;
            }

            .container {
                max-width: 550px;
                margin: auto;
                background: white;
                padding: 28px;
                border-radius: 12px;
            }

            h1 {
                color: #175b3b;
            }

            label {
                display: block;
                margin-top: 18px;
                font-weight: bold;
            }

            select, textarea {
                width: 100%;
                padding: 12px;
                margin-top: 8px;
                border: 1px solid #ccc;
                border-radius: 6px;
                box-sizing: border-box;
            }

            textarea {
                min-height: 110px;
            }

            button {
                margin-top: 22px;
                padding: 12px 20px;
                background: #198754;
                color: white;
                border: none;
                border-radius: 6px;
                cursor: pointer;
            }

            a {
                color: #198754;
            }
        </style>
    </head>

    <body>
        <div class="container">

            <h1>Report a Bin Issue</h1>

            <p>
                Report overflow, damage or another
                recycling bin problem.
            </p>

            <form method="POST">

                <label>Select Recycling Bin</label>

                <select name="bin_id" required>
                    <option value="">Select a bin</option>
                    <option value="BIN-001">BIN-001</option>
                    <option value="BIN-002">BIN-002</option>
                    <option value="BIN-003">BIN-003</option>
                    <option value="BIN-004">BIN-004</option>
                    <option value="BIN-005">BIN-005</option>
                </select>

                <label>Issue Type</label>

                <select name="issue_type" required>
                    <option value="">Select an issue</option>
                    <option value="Overflow">Overflow</option>
                    <option value="Damage">Damage</option>
                    <option value="Incorrect Signage">
                        Incorrect Signage
                    </option>
                    <option value="Other">Other</option>
                </select>

                <label>Description</label>

                <textarea
                    name="description"
                    placeholder="Describe the issue (optional)">
                </textarea>

                <button type="submit">
                    Submit Report
                </button>

            </form>

            <p>
                <a href="/">Back to Dashboard</a>
            </p>

        </div>
    </body>
    </html>
    """)


@app.route("/report/done")
def report_done():
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>Report Submitted</title>
    </head>
    <body style="font-family:Arial;padding:40px;">
        <h1>Report Submitted Successfully</h1>
        <p>Your recycling bin issue has been recorded.</p>
        <a href="/">Return to Dashboard</a>
    </body>
    </html>
    """


# ------------------------------------------
# REPORTS API
# ------------------------------------------

@app.route("/api/reports")
def get_reports():

    conn = get_db()

    reports = conn.execute("""
        SELECT * FROM reports
        ORDER BY id DESC
    """).fetchall()

    conn.close()

    return jsonify([
        dict(row) for row in reports
    ])


# ------------------------------------------
# STAFF LOGIN
# ------------------------------------------

@app.route("/staff/login", methods=["GET", "POST"])
def staff_login():

    error = ""

    if request.method == "POST":

        username = request.form.get("username", "")
        password = request.form.get("password", "")

        if (
            username == STAFF_USERNAME
            and password == STAFF_PASSWORD
        ):
            session["staff_logged_in"] = True

            return redirect(
                url_for("staff_dashboard")
            )

        error = "Incorrect username or password."

    return render_template_string("""
    <!DOCTYPE html>
    <html lang="en">

    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1">

        <title>Staff Login</title>

        <style>
            body {
                font-family: Arial, sans-serif;
                background: #f3f7f4;
                padding: 40px 15px;
            }

            .login-box {
                max-width: 400px;
                margin: auto;
                background: white;
                padding: 30px;
                border-radius: 12px;
                box-shadow: 0 4px 15px #0001;
            }

            h2 {
                color: #175b3b;
            }

            input {
                width: 100%;
                padding: 12px;
                margin: 10px 0;
                box-sizing: border-box;
                border: 1px solid #ccc;
                border-radius: 6px;
            }

            button {
                width: 100%;
                padding: 12px;
                background: #198754;
                color: white;
                border: none;
                border-radius: 6px;
                cursor: pointer;
            }

            .error {
                color: #c62828;
            }
        </style>
    </head>

    <body>

        <div class="login-box">

            <h2>Staff Login</h2>

            <p>Campus Recycling Management System</p>

            <p class="error">{{ error }}</p>

            <form method="POST">

                <input
                    name="username"
                    placeholder="Username"
                    required
                >

                <input
                    name="password"
                    type="password"
                    placeholder="Password"
                    required
                >

                <button type="submit">
                    Login
                </button>

            </form>

            <p><a href="/">Back to Dashboard</a></p>

        </div>

    </body>
    </html>
    """, error=error)


# ------------------------------------------
# PROFESSIONAL STAFF DASHBOARD
# ------------------------------------------

@app.route("/staff")
@staff_required
def staff_dashboard():

    conn = get_db()

    reports = conn.execute("""
        SELECT * FROM reports
        ORDER BY id DESC
    """).fetchall()

    total = conn.execute("""
        SELECT COUNT(*) FROM reports
    """).fetchone()[0]

    pending = conn.execute("""
        SELECT COUNT(*) FROM reports
        WHERE status = 'Pending'
    """).fetchone()[0]

    in_progress = conn.execute("""
        SELECT COUNT(*) FROM reports
        WHERE status = 'In Progress'
    """).fetchone()[0]

    resolved = conn.execute("""
        SELECT COUNT(*) FROM reports
        WHERE status = 'Resolved'
    """).fetchone()[0]

    conn.close()

    return render_template_string("""
    <!DOCTYPE html>
    <html lang="en">

    <head>
        <meta charset="UTF-8">

        <meta name="viewport"
              content="width=device-width, initial-scale=1">

        <title>Staff Portal | Campus Recycling</title>

        <style>
            * {
                box-sizing: border-box;
            }

            body {
                margin: 0;
                font-family: -apple-system, BlinkMacSystemFont,
                    "Segoe UI", Arial, sans-serif;
                background: #f4f7f5;
                color: #24352c;
            }

            .navbar {
                background: #123f2d;
                color: white;
                padding: 18px 5%;
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 20px;
            }

            .brand {
                font-size: 19px;
                font-weight: 700;
            }

            .brand small {
                display: block;
                font-size: 12px;
                font-weight: 400;
                color: #c5d9ce;
                margin-top: 4px;
            }

            .nav-links {
                display: flex;
                gap: 20px;
            }

            .nav-links a {
                color: white;
                text-decoration: none;
                font-size: 14px;
            }

            .container {
                max-width: 1250px;
                margin: 35px auto;
                padding: 0 25px;
            }

            .page-heading {
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 15px;
                margin-bottom: 28px;
            }

            .page-heading h1 {
                font-size: 28px;
                margin: 0 0 8px;
                color: #183e2d;
            }

            .page-heading p {
                margin: 0;
                color: #718078;
                font-size: 14px;
            }

            .date-label {
                color: #718078;
                font-size: 13px;
                background: white;
                border: 1px solid #e2e9e4;
                padding: 10px 15px;
                border-radius: 8px;
            }

            .stats-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 18px;
                margin-bottom: 28px;
            }

            .stat-card {
                background: white;
                padding: 23px;
                border-radius: 12px;
                border: 1px solid #e7ede9;
                box-shadow: 0 3px 12px #1437250a;
            }

            .stat-title {
                font-size: 13px;
                color: #718078;
                font-weight: 600;
            }

            .stat-number {
                font-size: 32px;
                font-weight: 700;
                margin-top: 15px;
                color: #183e2d;
            }

            .stat-note {
                font-size: 12px;
                color: #89958e;
                margin-top: 5px;
            }

            .reports-panel {
                background: white;
                border: 1px solid #e7ede9;
                border-radius: 12px;
                box-shadow: 0 3px 12px #1437250a;
                overflow: hidden;
            }

            .panel-header {
                padding: 22px 25px;
                border-bottom: 1px solid #edf0ee;
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 12px;
            }

            .panel-header h2 {
                font-size: 18px;
                color: #183e2d;
                margin: 0;
            }

            .panel-header p {
                font-size: 13px;
                color: #89958e;
                margin: 6px 0 0;
            }

            .report-count {
                background: #edf5ef;
                color: #246342;
                padding: 7px 12px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: 700;
            }

            .table-wrap {
                overflow-x: auto;
            }

            table {
                width: 100%;
                border-collapse: collapse;
                min-width: 900px;
            }

            th {
                background: #f8faf8;
                color: #65736a;
                font-size: 11px;
                text-transform: uppercase;
                letter-spacing: .6px;
                padding: 15px 18px;
                text-align: left;
            }

            td {
                padding: 17px 18px;
                border-top: 1px solid #edf0ee;
                font-size: 13px;
                color: #46554c;
            }

            tbody tr:hover {
                background: #fafcfb;
            }

            .report-id {
                font-weight: 700;
                color: #246342;
            }

            .bin-name {
                font-weight: 600;
                color: #263b30;
            }

            .description {
                max-width: 190px;
                overflow-wrap: anywhere;
            }

            .status {
                display: inline-block;
                padding: 6px 10px;
                border-radius: 20px;
                font-size: 11px;
                font-weight: 700;
                white-space: nowrap;
            }

            .status-pending {
                color: #946000;
                background: #fff3d5;
            }

            .status-progress {
                color: #245da8;
                background: #e8f1ff;
            }

            .status-resolved {
                color: #237044;
                background: #e5f5eb;
            }

            .status-form {
                display: flex;
                align-items: center;
                gap: 7px;
            }

            select {
                padding: 8px 9px;
                border: 1px solid #dce5df;
                border-radius: 6px;
                background: white;
                color: #35473b;
                font-size: 12px;
            }

            button {
                padding: 9px 13px;
                border: none;
                border-radius: 6px;
                background: #246342;
                color: white;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
            }

            button:hover {
                background: #174a31;
            }

            .empty-state {
                text-align: center;
                padding: 50px 20px;
                color: #829087;
            }

            .footer {
                text-align: center;
                padding: 25px;
                color: #89958e;
                font-size: 12px;
            }

            @media(max-width: 850px) {
                .stats-grid {
                    grid-template-columns: repeat(2, 1fr);
                }

                .navbar {
                    align-items: flex-start;
                    flex-direction: column;
                }
            }

            @media(max-width: 500px) {
                .stats-grid {
                    grid-template-columns: 1fr 1fr;
                    gap: 10px;
                }

                .stat-card {
                    padding: 15px;
                }

                .stat-number {
                    font-size: 26px;
                }

                .container {
                    padding: 0 14px;
                    margin-top: 22px;
                }
            }
        </style>
    </head>

    <body>

        <header class="navbar">

            <div class="brand">
                CAMPUS RECYCLE
                <small>Recycling Bin Monitoring System</small>
            </div>

            <nav class="nav-links">
                <a href="/">Main Dashboard</a>
                <a href="/staff/logout">Logout</a>
            </nav>

        </header>

        <main class="container">

            <section class="page-heading">

                <div>
                    <h1>Staff Issue Management</h1>
                    <p>
                        Monitor, review and manage reported
                        recycling bin issues.
                    </p>
                </div>

                <div class="date-label">
                    Staff Administration Portal
                </div>

            </section>

            <section class="stats-grid">

                <div class="stat-card">
                    <div class="stat-title">Total Reports</div>
                    <div class="stat-number">{{ total }}</div>
                    <div class="stat-note">All submitted issues</div>
                </div>

                <div class="stat-card">
                    <div class="stat-title">Pending</div>
                    <div class="stat-number">{{ pending }}</div>
                    <div class="stat-note">Awaiting staff action</div>
                </div>

                <div class="stat-card">
                    <div class="stat-title">In Progress</div>
                    <div class="stat-number">{{ in_progress }}</div>
                    <div class="stat-note">Currently being addressed</div>
                </div>

                <div class="stat-card">
                    <div class="stat-title">Resolved</div>
                    <div class="stat-number">{{ resolved }}</div>
                    <div class="stat-note">Successfully completed</div>
                </div>

            </section>

            <section class="reports-panel">

                <div class="panel-header">

                    <div>
                        <h2>Reported Bin Issues</h2>
                        <p>
                            Review submitted reports and update
                            their progress.
                        </p>
                    </div>

                    <span class="report-count">
                        {{ total }} REPORTS
                    </span>

                </div>

                {% if reports %}

                <div class="table-wrap">

                    <table>

                        <thead>
                            <tr>
                                <th>Report ID</th>
                                <th>Bin ID</th>
                                <th>Issue Type</th>
                                <th>Description</th>
                                <th>Submitted</th>
                                <th>Status</th>
                                <th>Update Status</th>
                            </tr>
                        </thead>

                        <tbody>

                        {% for report in reports %}

                            <tr>

                                <td class="report-id">
                                    #{{ report.id }}
                                </td>

                                <td class="bin-name">
                                    {{ report.bin_id }}
                                </td>

                                <td>
                                    {{ report.issue_type }}
                                </td>

                                <td class="description">
                                    {{ report.description or "No description provided" }}
                                </td>

                                <td>
                                    {{ report.created_at or "Not available" }}
                                </td>

                                <td>

                                    {% if report.status == "Pending" %}

                                        <span class="status status-pending">
                                            Pending
                                        </span>

                                    {% elif report.status == "In Progress" %}

                                        <span class="status status-progress">
                                            In Progress
                                        </span>

                                    {% else %}

                                        <span class="status status-resolved">
                                            Resolved
                                        </span>

                                    {% endif %}

                                </td>

                                <td>

                                    <form class="status-form"
                                        method="POST"
                                        action="{{ url_for(
                                            'update_report_status',
                                            report_id=report.id
                                        ) }}">

                                        <select name="status">

                                            {% for status in statuses %}

                                            <option value="{{ status }}"
                                                {% if report.status == status %}
                                                selected
                                                {% endif %}>
                                                {{ status }}
                                            </option>

                                            {% endfor %}

                                        </select>

                                        <button type="submit">
                                            Update
                                        </button>

                                    </form>

                                </td>

                            </tr>

                        {% endfor %}

                        </tbody>

                    </table>

                </div>

                {% else %}

                    <div class="empty-state">
                        No reports have been submitted yet.
                    </div>

                {% endif %}

            </section>

        </main>

        <footer class="footer">
            Campus Recycling Bin Monitoring and Reporting System
            <br>
            Staff Administration Portal
        </footer>

    </body>
    </html>
    """,
    reports=reports,
    statuses=VALID_STATUSES,
    total=total,
    pending=pending,
    in_progress=in_progress,
    resolved=resolved
    )


# ------------------------------------------
# UPDATE REPORT STATUS
# ------------------------------------------

@app.route(
    "/staff/reports/<int:report_id>/status",
    methods=["POST"]
)
@staff_required
def update_report_status(report_id):

    new_status = request.form.get("status", "")

    if new_status not in VALID_STATUSES:
        return "Invalid status.", 400

    conn = get_db()

    result = conn.execute("""
        UPDATE reports
        SET status = ?
        WHERE id = ?
    """, (new_status, report_id))

    conn.commit()
    conn.close()

    if result.rowcount == 0:
        return "Report not found.", 404

    return redirect(url_for("staff_dashboard"))


# ------------------------------------------
# STAFF LOGOUT
# ------------------------------------------

@app.route("/staff/logout")
@staff_required
def staff_logout():

    session.clear()

    return redirect(url_for("staff_login"))


# ------------------------------------------
# SYSTEM HEALTH CHECK
# ------------------------------------------

@app.route("/health")
def health():

    return jsonify({
        "status": "running",
        "system": "Campus Recycling Bin Monitoring System"
    })


# ------------------------------------------
# START APPLICATION
# ------------------------------------------

if __name__ == "__main__":

    create_database()

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
