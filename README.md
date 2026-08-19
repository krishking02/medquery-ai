# MedQuery AI

> Drop a research paper. Ask it anything. Get answers backed by the actual text.

I built MedQuery because I was tired of skimming 40-page PDFs to find one specific result buried in a methods section. Upload your medical papers, and the system chunks, embeds, and indexes them — then you just ask questions in plain English and get grounded answers pulled straight from the documents.

Built on [RocketRide](https://rocketride.org) for the pipeline orchestration, which handles the messy parts (parsing, chunking, embedding, retrieval) so the app code stays clean.

---

## How it works

Papers go through two paths inside the RocketRide engine:

**When you upload:**
Paper → Parser (extracts text from PDF/DOCX) → Chunker (splits into passages) → Embedding model (MiniLM) → ChromaDB (stores vectors)

**When you ask a question:**
Your question → Embedding model → ChromaDB (finds relevant chunks) → GPT-4o-mini (generates answer from context) → Back to you

The frontend talks to a FastAPI backend, which talks to RocketRide over WebSocket. Everything runs locally — your papers never leave your machine.

---

## What's under the hood

| What         | Using                               |
|-------------|-------------------------------------|
| UI          | React 19 + Vite + Tailwind          |
| API         | FastAPI + Uvicorn                   |
| Pipeline    | RocketRide engine (.pipe JSON)      |
| LLM         | OpenAI GPT-4o-mini                  |
| Embeddings  | MiniLM via sentence-transformers    |
| Vector store| ChromaDB (local)                    |

---

## Running it

You will need Node 18+, Python 3.11+, the RocketRide VS Code extension, and ChromaDB.

**Terminal 1 — start Chroma:**

    chroma run

**Terminal 2 — start the API:**

    cd api
    pip install -r requirements.txt
    python server.py

**Terminal 3 — start the frontend:**

    cd frontend
    npm install
    npm run dev

Open localhost:5173. Upload a paper. Ask questions. That is it.

The RocketRide engine needs to be running too — open the project in VS Code, hit the play button on the pipeline source node.

---

## The UI

Dark theme with a medical research aesthetic. Two tabs:

- **Query** — chat interface with clickable example questions to get you started. Answers stream in with latency tracking.
- **Library** — drag-and-drop upload area. Shows every indexed paper with file size and timestamp.

The empty state is not a blank screen — it gives you three example queries based on real breast cancer classification research, so there is always something to click.

---

## Project layout

    medquery-ai/
    ├── api/
    │   ├── server.py            # FastAPI with health checks, stats, validation
    │   └── requirements.txt
    ├── frontend/
    │   ├── src/
    │   │   ├── App.jsx          # React — Query + Library tabs, DNA helix motif
    │   │   └── index.css
    │   └── vite.config.js
    ├── Dockerfile
    └── README.md

---

## Why RocketRide and not just LangChain?

I could have wired this up with LangChain directly. But RocketRide gives me a visual pipeline I can tweak without rewriting code, portable JSON I can version-control and deploy anywhere, and built-in tracing for every token and millisecond. Swapping OpenAI for Claude or Chroma for Pinecone is a dropdown change, not a refactor. For a production app that needs to evolve, that matters.

---

## About me

**Jaya Krishna Gobbilla**
M.S. Applied Machine Learning, George Mason University

I build end-to-end ML systems — from data pipelines to model development to production deployment. My research is in medical imaging (breast cancer classification with deformable transformers, retinal disease detection with attention-pooled EfficientNets).

Two published papers:
- **CaDT-Net** — Cascaded Deformable Transformer for breast cancer histopathology (ICONIP 2024, 97.8% validation accuracy on BreakHis)
- **Corrosion detection** using deep learning (ICICAT/IEEE 2024)

Find me:
- Portfolio → https://krishna-portfolio-lovat-beta.vercel.app
- GitHub → https://github.com/krishking02
- LinkedIn → https://linkedin.com/in/jaya-krishna-g-398617388

---

MIT License
