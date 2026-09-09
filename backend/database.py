import sqlite3
from pathlib import Path


DATABASE_PATH = Path(__file__).resolve().parent / "layer8.db"


def create_database():
    connection = sqlite3.connect(DATABASE_PATH)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            created_at TEXT NOT NULL,
            total_packets INTEGER NOT NULL,
            protocol_breakdown TEXT NOT NULL,
            dns_requests INTEGER NOT NULL,
            dns_responses INTEGER NOT NULL,
            sample_dns_queries TEXT NOT NULL,
            issues_found INTEGER NOT NULL,
            top_conversations TEXT NOT NULL,
            summary TEXT NOT NULL
        )
    """)

    columns = {
        row[1]
        for row in connection.execute("PRAGMA table_info(reports)")
    }

    if "timeline" not in columns:
        connection.execute("ALTER TABLE reports ADD COLUMN timeline TEXT")

    connection.commit()
    connection.close()


def save_report(
        filename, 
        created_at,
        total_packets,
        protocol_breakdown,
        dns_requests,
        dns_responses,
        sample_dns_queries,
        issues_found,
        top_conversations,
        summary,
        timeline    
):
    connection = sqlite3.connect(DATABASE_PATH)

    cursor = connection.execute("""
        INSERT INTO reports (
            filename,
            created_at,
            total_packets,
            protocol_breakdown,
            dns_requests,
            dns_responses,
            sample_dns_queries,
            issues_found,
            top_conversations,
            summary,
            timeline
        ) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        filename,
        created_at,
        total_packets,
        protocol_breakdown,
        dns_requests,
        dns_responses,
        sample_dns_queries,
        issues_found,
        top_conversations,
        summary,
        timeline
    ))

    connection.commit()

    report_id = cursor.lastrowid #this means give me the ID of the row last inserted.
    connection.close()
    return report_id

def get_report(report_id):
    connection = sqlite3.connect(DATABASE_PATH)

    connection.row_factory = sqlite3.Row

    report = connection.execute("""
        SELECT * FROM reports WHERE id = ?
    """, (report_id,)).fetchone()

    connection.close()

    return report

def get_reports():
    connection = sqlite3.connect(DATABASE_PATH) #opens connection to database
    connection.row_factory = sqlite3.Row #access columns by name

    reports = connection.execute("""
        SELECT id,filename, created_at, total_packets
        FROM reports
        ORDER BY created_at DESC, id DESC
    """).fetchall() #retrieves all matching rows.

    connection.close() #close database
    return [dict(report) for report in reports] #converts row into py dict for backend.

create_database()