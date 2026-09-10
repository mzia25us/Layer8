# ------ THESE ARE HOW TO GET TO THE WEBSITE AND RUN UVICORN ------
# http://127.0.0.1:8000 -> THIS IS HOW TO GET TO THE WEBSITE.
# This is how to start UVICORN.
# cd C:\Users\mzia2\Layer8\backend
# python -m uvicorn app:app --reload
import os
import json
import tempfile
import math
from collections import Counter
from datetime import datetime
from database import create_database, save_report, get_report, get_reports

import ollama
from pathlib import Path
# scapy functions used for PCAP parsing
from scapy.all import rdpcap, TCP, UDP, ARP, DNS, IP, ICMP

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI()
create_database()

# Go from backend/app.py up to Layer8, then into frontend
PROJECT_FOLDER = Path(__file__).resolve().parent.parent
FRONTEND_FOLDER = PROJECT_FOLDER / "frontend"

# Lets FastAPI access index.html, style.css and app.js
app.mount(
    "/frontend",
    StaticFiles(directory=str(FRONTEND_FOLDER)),
    name="frontend"
)

@app.get("/")
def home():
    return FileResponse(str(FRONTEND_FOLDER / "index.html"))
def build_timeline(packets):
    if len(packets) == 0:
        return {
            "start_timestamp": None,
            "end_timestamp": None,
            "duration_seconds": 0,
            "interval_seconds": 1,
            "points": []
        }

    timestamps = [float(packet.time) for packet in packets]

    start = min(timestamps)
    end = max(timestamps)
    duration = end - start

    interval = max(1, math.ceil(duration / 120))

    counts = Counter(
        int((timestamp - start) // interval)
        for timestamp in timestamps
    )

    protocol_layers = {
        "TCP": TCP,
        "UDP": UDP,
        "DNS": DNS,
        "ARP": ARP,
        "ICMP": ICMP
    }

    protocol_counts = {
        name: Counter()
        for name in protocol_layers
    }

    for packet in packets:
        bucket = int((float(packet.time) - start) // interval)

        for name, layer in protocol_layers.items():
            if packet.haslayer(layer):
                protocol_counts[name][bucket] += 1   

    last_interval = int(duration // interval)

    points = [
        {
            "elapsed_seconds": index * interval,
            "packet_count": counts.get(index, 0),
            "protocols": {
                name: bucket_counts.get(index, 0)
                for name, bucket_counts in protocol_counts.items()
            }
        }
        for index in range(last_interval + 1)
    ]

    return {
        "start_timestamp": start,
        "end_timestamp": end,
        "duration_seconds": duration,
        "interval_seconds": interval,
        "points": points
    }

def analyse_pcap(file_path):
    packets = rdpcap(file_path)

    protocol_counts = Counter()
    ip_conversations = Counter()
    dns_queries = []

    dns_requests = 0
    dns_responses = 0

    for pkt in packets:
        if pkt.haslayer(TCP):
            protocol_counts['TCP'] += 1

        if pkt.haslayer(UDP):
            protocol_counts['UDP'] += 1

        if pkt.haslayer(ARP):
            protocol_counts['ARP'] += 1

        if pkt.haslayer(DNS):
            protocol_counts['DNS'] += 1

            dns_layer = pkt[DNS]

            if dns_layer.qr == 0:
                dns_requests += 1

                if dns_layer.qd:
                    domain = dns_layer.qd.qname.decode(
                        errors='ignore' 
                    ).rstrip('.')

                    dns_queries.append(domain)

            elif dns_layer.qr == 1:
                dns_responses += 1

        if pkt.haslayer(IP):
            src = pkt[IP].src
            dst = pkt[IP].dst

            ip_conversations[(src, dst)] += 1

    issues_found = 0

    if dns_requests > 0 and dns_responses == 0:
        issues_found += 1

    if len(ip_conversations) > 10:
        issues_found += 1

    findings = {
        "total_packets": len(packets),
        "timeline": build_timeline(packets),
        "protocol_breakdown": dict(protocol_counts),
        "top_conversations": [
            {
                "source": src,
                "destination": dst,
                "packet_count": count,
            }
            for (src, dst), count in ip_conversations.most_common(5)

        ],

        "dns_requests": dns_requests,
        "dns_responses": dns_responses,
        "sample_dns_queries": dns_queries[:5],
        "issues_found": issues_found
    }

    return findings

def generate_ai_summary(findings):
    prompt = f"""
You are Layer8, a beginner-friendly network troubleshooting assistant.
Explain these PCAP findings in simple terms.

Findings:
 - Total packets: {findings["total_packets"]}
 - Protocol breakdown: {findings["protocol_breakdown"]}
 - DNS requests: {findings["dns_requests"]}
 - DNS responses: {findings["dns_responses"]}
 - Sample DNS queries: {findings["sample_dns_queries"]}
 - Top conversations: {findings["top_conversations"]}

Use these headings:

1. Quick summary
2. What was detected
3. Why it matters
4. Things worth checking
5. Suggested next steps

Keep it concise and beginner-friendly. Avoid too much heavy, technical jargon. 

Think as if you are explaining it to a non-technical person.

Important:
 - Explain only what is supported by the findings. 
 - Say "may" or "could" for possible causes.
 - Do not claim traffic is malicious without clear evidence.
"""
    
    response = ollama.chat(
        model="llama3.2:3b",
        messages=[
            {
                "role": "user",
                "content": prompt,
            }
        ],
    )

    return response['message']['content']

@app.post("/analyse")
async def analyse_file(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Please choose a PCAP file first."
        )
    
    if not file.filename.lower().endswith(".pcap"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid PCAP file."
        )
    
    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".pcap",
        ) as temp_file:
            temp_file.write(await file.read())
            temp_path = temp_file.name

        findings = analyse_pcap(temp_path)

        summary = generate_ai_summary(findings)

        created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        report_id = save_report(
            file.filename,
            created_at,
            findings["total_packets"],
            json.dumps(findings["protocol_breakdown"]),
            findings["dns_requests"],
            findings["dns_responses"],
            json.dumps(findings["sample_dns_queries"]),
            findings["issues_found"],
            json.dumps(findings["top_conversations"]),
            summary,
            json.dumps(findings["timeline"])
        )

        return{
            "report_id": report_id,
            "summary": summary,
            "total_packets": findings["total_packets"],
            "protocol_breakdown": findings["protocol_breakdown"],
            "dns_requests": findings["dns_requests"],
            "dns_responses": findings["dns_responses"],
            "sample_dns_queries": findings["sample_dns_queries"],
            "issues_found": findings["issues_found"],
            "top_conversations": findings["top_conversations"],
        }

    except Exception as error:
        print("Something went wrong:", error)

        raise HTTPException(
            status_code=500,
            detail="Layer8 could not analyse that PCAP file.",
        )
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

@app.get("/reports")
def read_reports():
    return get_reports()

@app.get("/reports/{report_id}")
def read_report(report_id: int):
    report = get_report(report_id)

    if report is None:
        raise HTTPException(
            status_code=404,
            detail="Report not found."  
        )
    
    return {
        "report_id": report["id"],
        "filename": report["filename"],
        "created_at": report["created_at"],
        "total_packets": report["total_packets"],
        "protocol_breakdown": json.loads(report["protocol_breakdown"]),
        "dns_requests": report["dns_requests"],
        "dns_responses": report["dns_responses"],
        "sample_dns_queries": json.loads(report["sample_dns_queries"]),
        "issues_found": report["issues_found"],
        "top_conversations": json.loads(report["top_conversations"]),
        "summary": report["summary"],
        "timeline": (
            json.loads(report["timeline"])
            if report["timeline"] is not None
            else None
        ),
    }