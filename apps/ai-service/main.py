import os
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from src.models.isa95_schema import ExtractionResult, ISA95Entity
from src.pipelines.document_parser import DocumentParser, ParseResult
from src.pipelines.extraction import ExtractionPipeline
from src.services.llm_client import LLMClient

logger = structlog.get_logger()

# Global service instances
llm_client: LLMClient | None = None
extraction_pipeline: ExtractionPipeline | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global llm_client, extraction_pipeline

    logger.info("starting_ai_service")

    # Initialize LLM client
    llm_client = LLMClient(
        openai_api_key=os.getenv("OPENAI_API_KEY"),
        anthropic_api_key=os.getenv("ANTHROPIC_API_KEY"),
    )

    # Initialize extraction pipeline
    extraction_pipeline = ExtractionPipeline(
        llm_client=llm_client,
    )

    logger.info("ai_service_ready")
    yield

    logger.info("shutting_down_ai_service")


app = FastAPI(
    title="UNS AI Service",
    description="Document parsing and ISA-95 extraction pipeline",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "uns-ai"}


@app.post("/parse", response_model=ParseResult)
async def parse_document(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    allowed_extensions = {".pdf", ".docx", ".doc", ".xlsx", ".xls"}
    ext = os.path.splitext(file.filename)[1].lower()

    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Allowed: {allowed_extensions}",
        )

    try:
        content = await file.read()
        parser = DocumentParser()
        result = parser.parse(content, filename=file.filename, file_type=ext)

        logger.info(
            "document_parsed",
            filename=file.filename,
            pages=len(result.pages),
            tables=len(result.tables),
            text_length=len(result.text),
        )

        return result
    except Exception as e:
        logger.error("parse_failed", filename=file.filename, error=str(e))
        raise HTTPException(status_code=500, detail=f"Parse failed: {str(e)}")


class ExtractRequest(BaseModel):
    document_type: str = "EQUIPMENT_LIST"
    text: str


@app.post("/extract", response_model=ExtractionResult)
async def extract_entities(request: ExtractRequest):
    if not request.text:
        raise HTTPException(status_code=400, detail="No text provided")

    if not extraction_pipeline:
        raise HTTPException(status_code=503, detail="Extraction pipeline not ready")

    try:
        result = await extraction_pipeline.extract(
            text=request.text,
            document_type=request.document_type,
        )

        logger.info(
            "extraction_completed",
            document_type=request.document_type,
            entities_count=len(result.entities),
            avg_confidence=result.confidence,
        )

        return result
    except Exception as e:
        logger.error("extraction_failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")


@app.get("/models/{model_id}/entities", response_model=list[ISA95Entity])
async def get_model_entities(model_id: str):
    # Placeholder: will query database in production
    return []


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000")),
        reload=os.getenv("ENV", "production") == "development",
    )
