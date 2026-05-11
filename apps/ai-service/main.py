import os
from contextlib import asynccontextmanager
from typing import Any

import structlog
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from src.models.isa95_schema import ExtractionResult, ISA95Entity
from src.pipelines.document_parser import DocumentParser, ParseResult
from src.pipelines.extraction import ExtractionPipeline
from src.services.embedding_client import EmbeddingClient
from src.services.knowledge_base import KnowledgeBase
from src.services.llm_client import LLMClient
from src.services.template_matcher import TemplateMatcher

logger = structlog.get_logger()

# Global service instances
llm_client: LLMClient | None = None
embedding_client: EmbeddingClient | None = None
template_matcher: TemplateMatcher | None = None
knowledge_base: KnowledgeBase | None = None
extraction_pipeline: ExtractionPipeline | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global llm_client, embedding_client, template_matcher, knowledge_base, extraction_pipeline

    logger.info("starting_ai_service")

    # Initialize LLM client
    llm_client = LLMClient(
        openai_api_key=os.getenv("OPENAI_API_KEY"),
        anthropic_api_key=os.getenv("ANTHROPIC_API_KEY"),
    )

    # Initialize embedding client
    embedding_client = EmbeddingClient(
        api_key=os.getenv("OPENAI_API_KEY"),
    )

    # Initialize knowledge base
    knowledge_base = KnowledgeBase(embedding_client=embedding_client)

    # Initialize template matcher
    template_matcher = TemplateMatcher(llm_client=llm_client)

    # Initialize extraction pipeline with template + RAG support
    extraction_pipeline = ExtractionPipeline(
        llm_client=llm_client,
        template_matcher=template_matcher,
        knowledge_base=knowledge_base,
    )

    logger.info("ai_service_ready")
    yield

    # Cleanup
    if knowledge_base:
        await knowledge_base.close()

    logger.info("shutting_down_ai_service")


app = FastAPI(
    title="UNS AI Service",
    description="Document parsing and ISA-95 extraction pipeline with template matching and RAG",
    version="0.2.0",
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
    return {"status": "ok", "service": "uns-ai", "version": "0.2.0"}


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
    document_id: str | None = None
    template_id: str | None = None
    template: dict[str, Any] | None = None
    use_rag: bool = True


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
            document_id=request.document_id,
            template_id=request.template_id,
            template=request.template,
            use_rag=request.use_rag,
        )

        logger.info(
            "extraction_completed",
            document_type=request.document_type,
            document_id=request.document_id,
            template_id=request.template_id,
            use_rag=request.use_rag,
            entities_count=len(result.entities),
            avg_confidence=result.confidence,
        )

        return result
    except Exception as e:
        logger.error("extraction_failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")


class TemplateMatchRequest(BaseModel):
    text: str


class TemplateMatchResponse(BaseModel):
    unit_type: str | None
    template_code: str | None
    confidence: float
    reasoning: str


@app.post("/templates/match", response_model=TemplateMatchResponse)
async def match_template(request: TemplateMatchRequest):
    if not request.text:
        raise HTTPException(status_code=400, detail="No text provided")

    if not template_matcher:
        raise HTTPException(status_code=503, detail="Template matcher not ready")

    result = await template_matcher.match(request.text)
    return TemplateMatchResponse(
        unit_type=result.unit_type,
        template_code=result.template_code,
        confidence=result.confidence,
        reasoning=result.reasoning,
    )


class KnowledgeIndexRequest(BaseModel):
    document_id: str
    text: str
    pages: list[dict[str, Any]] | None = None
    extraction_result: dict[str, Any] | None = None


@app.post("/knowledge/index")
async def index_to_knowledge_base(request: KnowledgeIndexRequest):
    if not knowledge_base:
        raise HTTPException(status_code=503, detail="Knowledge base not ready")

    try:
        count = await knowledge_base.index_document(
            document_id=request.document_id,
            text=request.text,
            pages=request.pages,
            extraction_result=request.extraction_result,
        )
        return {"indexed": count, "document_id": request.document_id}
    except Exception as e:
        logger.error("knowledge_index_failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"Index failed: {str(e)}")


class KnowledgeRetrieveRequest(BaseModel):
    query: str
    unit_type: str | None = None
    k: int = 5


@app.post("/knowledge/retrieve")
async def retrieve_from_knowledge_base(request: KnowledgeRetrieveRequest):
    if not knowledge_base:
        raise HTTPException(status_code=503, detail="Knowledge base not ready")

    try:
        results = await knowledge_base.retrieve_context(
            query_text=request.query,
            unit_type=request.unit_type,
            k=request.k,
        )
        return {"results": results}
    except Exception as e:
        logger.error("knowledge_retrieve_failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"Retrieve failed: {str(e)}")


@app.get("/knowledge/stats")
async def knowledge_base_stats():
    if not knowledge_base:
        raise HTTPException(status_code=503, detail="Knowledge base not ready")

    try:
        stats = await knowledge_base.get_stats()
        return stats
    except Exception as e:
        logger.error("knowledge_stats_failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"Stats failed: {str(e)}")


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
