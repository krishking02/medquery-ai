"""
MedQuery AI — Backend API
Medical Research Paper Q&A powered by RocketRide AI Pipelines

Author: Jaya Krishna Gobbilla
Stack:  FastAPI + RocketRide Python SDK + Chroma
"""

import os
import logging
import time
from datetime import datetime
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ── Config ────────────────────────────────────────────────────────────────────

class Config:
    ROCKETRIDE_URI: str = os.getenv("ROCKETRIDE_URI", "ws://localhost:5565")
    PIPELINE_PATH: str = os.getenv("PIPELINE_PATH", "../rocketride-projects/myapp.pipe")
    MAX_FILE_SIZE: int = 50 * 1024 * 1024  # 50 MB
    ALLOWED_TYPES: set = {
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
    VERSION: str = "1.0.0"

cfg = Config()


# ── Logging ───────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s │ %(levelname)-7s │ %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("medquery")


# ── State ─────────────────────────────────────────────────────────────────────

class AppState:
    """Tracks indexed documents and query stats across the session."""

    def __init__(self):
        self.documents: list[dict] = []
        self.total_queries: int = 0
        self.total_docs: int = 0
        self.boot_time: str = datetime.utcnow().isoformat() + "Z"

    def record_doc(self, name: str, size_kb: float, mime: str):
        self.documents.append({
            "name": name,
            "size_kb": round(size_kb, 1),
            "mime": mime,
            "indexed_at": datetime.utcnow().isoformat() + "Z",
        })
        self.total_docs += 1

    def record_query(self):
        self.total_queries += 1

state = AppState()


# ── Lifespan ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("┌─────────────────────────────────────────┐")
    log.info("│          MedQuery AI  v%s             │", cfg.VERSION)
    log.info("│   Medical Research Paper Intelligence    │")
    log.info("├─────────────────────────────────────────┤")
    log.info("│  Engine   : %s", cfg.ROCKETRIDE_URI)
    log.info("│  Pipeline : %s", cfg.PIPELINE_PATH)
    log.info("│  Max file : %d MB", cfg.MAX_FILE_SIZE // (1024 * 1024))
    log.info("└─────────────────────────────────────────┘")
    yield
    log.info("MedQuery AI shutting down — %d docs indexed, %d queries served",
             state.total_docs, state.total_queries)


# ── App ───────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="MedQuery AI",
    description="Medical Research Paper Q&A — powered by RocketRide",
    version=cfg.VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ───────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000,
                          examples=["What CNN architectures work best for breast cancer classification?"])

class ChatResponse(BaseModel):
    answer: str
    latency_ms: int
    sources: Optional[list[str]] = None

class IngestResponse(BaseModel):
    status: str
    filename: str
    size_kb: float
    latency_ms: int

class HealthResponse(BaseModel):
    status: str
    version: str
    engine: str
    uptime_since: str
    documents_indexed: int
    queries_served: int


# ── Pipeline helpers ──────────────────────────────────────────────────────────

async def _run_pipeline(payload, objinfo=None, mimetype=None):
    """
    Connect to RocketRide, send data through the pipeline, return result.
    Each call gets its own connection — keeps things stateless and clean.
    """
    try:
        from rocketride import RocketRideClient
    except ImportError:
        raise HTTPException(503, "RocketRide SDK not installed — run: pip install rocketride")

    try:
        async with RocketRideClient(uri=cfg.ROCKETRIDE_URI) as client:
            session = await client.use(filepath=cfg.PIPELINE_PATH)
            token = session["token"]

            if objinfo and mimetype:
                result = await client.send(token, payload, objinfo, mimetype)
            else:
                result = await client.send(token, payload)

            await client.terminate(token)
            return result
    except ConnectionRefusedError:
        raise HTTPException(503, "RocketRide engine is not running")
    except Exception as e:
        log.error("Pipeline error: %s", str(e))
        raise HTTPException(502, f"Pipeline failed: {str(e)}")


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/api/health", response_model=HealthResponse)
async def health():
    """System health check — confirms the API is alive and reports stats."""
    return HealthResponse(
        status="healthy",
        version=cfg.VERSION,
        engine=cfg.ROCKETRIDE_URI,
        uptime_since=state.boot_time,
        documents_indexed=state.total_docs,
        queries_served=state.total_queries,
    )


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """
    Send a natural-language question to the RAG pipeline.
    Returns an answer grounded in the indexed research papers.
    """
    log.info("Query: %.80s...", req.question)
    t0 = time.perf_counter()

    result = await _run_pipeline(req.question)
    latency = int((time.perf_counter() - t0) * 1000)

    state.record_query()
    log.info("Answered in %dms", latency)

    answer = result if isinstance(result, str) else str(result)
    return ChatResponse(answer=answer, latency_ms=latency)


@app.post("/api/ingest", response_model=IngestResponse)
async def ingest(file: UploadFile = File(...)):
    """
    Ingest a research paper into the vector store via the RocketRide pipeline.
    Supports PDF, TXT, and DOCX up to 50 MB.
    """
    # Validate file type
    if file.content_type and file.content_type not in cfg.ALLOWED_TYPES:
        raise HTTPException(
            415,
            f"Unsupported file type: {file.content_type}. "
            f"Accepted: PDF, TXT, DOCX"
        )

    content = await file.read()
    size_kb = len(content) / 1024

    # Validate file size
    if len(content) > cfg.MAX_FILE_SIZE:
        raise HTTPException(413, f"File exceeds {cfg.MAX_FILE_SIZE // (1024*1024)} MB limit")

    if len(content) == 0:
        raise HTTPException(400, "Empty file")

    log.info("Ingesting: %s (%.1f KB)", file.filename, size_kb)
    t0 = time.perf_counter()

    await _run_pipeline(
        content,
        objinfo={"name": file.filename},
        mimetype=file.content_type or "application/octet-stream",
    )

    latency = int((time.perf_counter() - t0) * 1000)
    state.record_doc(file.filename, size_kb, file.content_type or "unknown")
    log.info("Indexed %s in %dms", file.filename, latency)

    return IngestResponse(
        status="indexed",
        filename=file.filename,
        size_kb=round(size_kb, 1),
        latency_ms=latency,
    )


@app.get("/api/library")
async def library():
    """List all indexed documents with metadata."""
    return {
        "count": state.total_docs,
        "documents": state.documents,
    }


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
