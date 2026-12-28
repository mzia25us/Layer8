# Layer8

**Making network traffic easier to understand**

Layer8 is a locally hosted, AI-assisted network traffic analysis application which has been designed to make packet capture analysis and network troubleshooting more accessible to junior/beginner users. 

Built using Python, Scapy, FastAPI and Ollama, Layer8 extracts structured network statistics from PCAP files and translates technical findings into plain-English explanations for easier understanding. 

## Project Motivation

Understanding network traffic can be difficult for individuals who are unfamiliar with the networking protocols, packet structures and troubleshooting methodologies. 

Whilst there are existing tools such as Wireshark, which do provide detailed packet-level visibility, interpreting this information still requires technical knowledge. 

Beginners in the field may not necessarily have that knowledge to begin with yet. 

I developed Layer8 to bridge this gap, helping users in understanding not only what is happening with their network traffic but also why particular observations may be worth investigating. 

What Layer8 is not intended for is to become a replacement for existing packet analysis tools, but to complement them through accessible explanations and structured reporting. 

## Features

- PCAP file upload and automated packet analysis.
- TCP, UDP, DNS and ARP protocol analysis.
- DNS request and response statistics.
- Identification of the 5 busiest IPv4 address pairs.
- Rule-based troubleshooting indicators.
- Locally generated AI explanations using Llama 3.2 3B.
- Interactive network statistics dashboard.
- Persistent report storage using SQLite.
- Searchable report history.
- Downloadable PDF reports.
- Interactive networking glossary containing 30 terms.

## How It Works

1. The user uploads a PCAP file through the web interface.
2. The FastAPI backend temporarily stores the uploaded capture.
3. Scapy parses the packets and extracts structured network statistics.
4. Selected findings are passed to a locally hosted language model through Ollama.
5. The model generates an accessible explanation of the findings.
6. The analysis and generated explanation are stored in SQLite.
7. The user can explore their findings to assist in their understanding through the report overview and statistics dashboard.

```mermaid
flowchart TD
    A[PCAP Upload] --> B[FastAPI Backend]
    B --> C[Scapy Packet Analysis]
    C --> D[Structured Network Findings]
    D --> E[Local LLM - Ollama]
    E --> F[Plain-English Summary]
    D --> G[SQLite Database]
    F --> G
    G --> H[Network Dashboard]
    G --> I[Report Overview]
    I --> J[PDF Export]
```

## Evidence-Based AI Integration

A fundamental design decision with Layer8 is how network analysis is separated from the AI interpretation. 

Scapy performs the packet analysis and calculates the underlying statistics independently. The language model receives selected structured findings rather than the entire raw packet capture. 

The model is instructed to:

- Explain only information supported by the supplied findings.
- Distinguish observations from possible explanations.
- Avoid unsupported claims of malicious activity.
- Suggest relevant troubleshooting steps.
- Use accessible, beginner-friendly terminology.

What this approach does is that it is an aim to reduce AI hallucinations whilst maintaining the usefulness of natural-language explanations. Generated explanations should still be validated against the underlying network statistics. 

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend logic and network analysis |
| FastAPI | REST API and file handling |
| Scapy | Packet capture parsing |
| Ollama | Local language model inference |
| Llama 3.2 3B | AI-assisted explanations |
| SQLite | Persistent report storage |
| HTML, CSS and JavaScript | Frontend development |
| Chart.js | Network data visualisation |
| jsPDF | PDF report generation |
| Uvicorn | ASGI application server |

## Installation

### Prerequisites

- Python 3
- pip
- Ollama
- A modern web browser

## Install Python Dependencies

```bash
pip install fastapi uvicorn python-multipart scapy ollama
```

### Download the Language model

```bash
ollama pull llama3.2:3b
```

Ensure Ollama is running locally before starting Layer8. 

### Run the Application

Navigate to the backend directory:

```bash
cd backend
```

Start the FastAPI server:

```bash
python -m uvicorn app:app --reload
```

Open the application at:

http://127.0.0.1:8000

## Project Structure

```text
Layer8/
├── backend/
│   ├── app.py
│   ├── database.py
│   └── layer8.db
├── frontend/
│   ├── index.html
│   ├── app.js
│   ├── summary.html
│   ├── summary.js
│   ├── dashboard.html
│   ├── dashboard.js
│   ├── reports.html
│   ├── reports.js
│   ├── glossary.html
│   ├── glossary.js
│   ├── glossary.json
│   └── style.css
└── README.md
```

## Privacy and Security

Layer8 is designed to run locally, allowing packet analysis, language model inferences and report storage to take place on the host machine. 

Temporary PCAP files are removed following analysis. But, the saved reports may contain sensitive network information, such as IP addresses and DNS queries. 

Users should only analysis network traffic they are authorised to inspect. 

The current application is intended for local use and is not hardened for public deployment. 

## Current Limitations

- AI-generated interpretations require human validation.
- Network troubleshooting indicators are based on simple heuristics.
- DNS requests and responses are counted independently rather than matched by transaction.
- IPv4 conversation analysis does not currently include IPv6.
- Large packet captures may require significant memory.
- Report generation currently depends on the availability of the local language model.

## Potential Future Improvements

- [ ] Interactive network traffic timelines.
- [ ] DNS transaction correlation.
- [ ] Expanded protocol analysis and IPv6 support.
- [ ] More sophisticated network anomaly detection.
- [ ] Automated packet analysis testing.
- [ ] Improved handling of large packet captures.
- [ ] Additional application security controls.
- [ ] Analysis-only mode without AI.

## About the Developer

Developed by Mahnoor Zia. 

Layer8 is an independent personal project developed to strengthen my understanding of network protocols, packet analysis, full-stack development and responsible AI integration. 

*This is Layer8 V.1 with improvements still to come. Not the final working model.*
