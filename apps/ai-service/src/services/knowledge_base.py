import json
import os
from typing import Any

import asyncpg
import structlog

from src.services.embedding_client import EmbeddingClient

logger = structlog.get_logger()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://uns:uns_password@localhost:5432/uns_platform")


class KnowledgeBase:
    """Vector knowledge base backed by PostgreSQL + pgvector.

    Stores document chunks, entities, and corrections as embeddings
    for RAG retrieval during extraction.
    """

    def __init__(self, embedding_client: EmbeddingClient):
        self.embedding_client = embedding_client
        self._pool: asyncpg.Pool | None = None

    async def _get_pool(self) -> asyncpg.Pool:
        if self._pool is None or self._pool._closed:
            self._pool = await asyncpg.create_pool(DATABASE_URL, min_size=2, max_size=10)
        return self._pool

    async def close(self) -> None:
        if self._pool and not self._pool._closed:
            await self._pool.close()

    @staticmethod
    def _chunk_document(text: str, pages: list[dict] | None = None, chunk_size: int = 800) -> list[dict]:
        """Split document into semantic chunks by page/paragraph.

        If pages are provided, chunk by page. Otherwise chunk by paragraph.
        """
        chunks: list[dict] = []

        if pages:
            for page in pages:
                page_num = page.get("page_number", 0)
                page_text = page.get("text", "")
                if not page_text.strip():
                    continue
                # If page is too long, split by paragraphs
                if len(page_text) > chunk_size * 2:
                    paragraphs = [p.strip() for p in page_text.split("\n") if p.strip()]
                    current_chunk = ""
                    for para in paragraphs:
                        if len(current_chunk) + len(para) > chunk_size and current_chunk:
                            chunks.append({
                                "text": current_chunk.strip(),
                                "page_number": page_num,
                            })
                            current_chunk = para
                        else:
                            current_chunk += "\n" + para if current_chunk else para
                    if current_chunk.strip():
                        chunks.append({
                            "text": current_chunk.strip(),
                            "page_number": page_num,
                        })
                else:
                    chunks.append({"text": page_text.strip(), "page_number": page_num})
        else:
            # Fallback: chunk by paragraphs
            paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
            current_chunk = ""
            for para in paragraphs:
                if len(current_chunk) + len(para) > chunk_size and current_chunk:
                    chunks.append({"text": current_chunk.strip(), "page_number": 0})
                    current_chunk = para
                else:
                    current_chunk += "\n\n" + para if current_chunk else para
            if current_chunk.strip():
                chunks.append({"text": current_chunk.strip(), "page_number": 0})

        return chunks

    async def index_document(
        self,
        document_id: str,
        text: str,
        pages: list[dict] | None = None,
        extraction_result: dict | None = None,
    ) -> int:
        """Index a document's content and extraction results to the knowledge base.

        Returns number of entries indexed.
        """
        pool = await self._get_pool()
        count = 0

        # 1. Index document chunks
        chunks = self._chunk_document(text, pages)
        if chunks:
            chunk_texts = [c["text"] for c in chunks]
            embeddings = await self.embedding_client.embed(chunk_texts)

            async with pool.acquire() as conn:
                for chunk, embedding in zip(chunks, embeddings):
                    if not embedding:
                        continue
                    await conn.execute(
                        """
                        INSERT INTO "KnowledgeEntry"
                        ("id", "documentId", "entryType", "content", "embedding", "metadata", "createdAt")
                        VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW())
                        """,
                        document_id,
                        "DOCUMENT_CHUNK",
                        chunk["text"],
                        str(embedding),  # pgvector accepts array string format
                        json.dumps({"pageNumber": chunk["page_number"]}),
                    )
                    count += 1

        # 2. Index extracted entities
        if extraction_result:
            entities = extraction_result.get("entities", [])
            entity_texts = []
            entity_metas = []
            for e in entities:
                text_repr = f"{e.get('name', '')} ({e.get('equipmentId', '')}): {json.dumps(e.get('attributes', {}), ensure_ascii=False)}"
                entity_texts.append(text_repr)
                entity_metas.append({
                    "entityType": e.get("entityType"),
                    "equipmentId": e.get("equipmentId"),
                    "name": e.get("name"),
                })

            if entity_texts:
                embeddings = await self.embedding_client.embed(entity_texts)
                async with pool.acquire() as conn:
                    for text_repr, meta, embedding in zip(entity_texts, entity_metas, embeddings):
                        if not embedding:
                            continue
                        await conn.execute(
                            """
                            INSERT INTO "KnowledgeEntry"
                            ("id", "documentId", "entryType", "content", "embedding", "metadata", "createdAt")
                            VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW())
                            """,
                            document_id,
                            "ENTITY",
                            text_repr,
                            str(embedding),
                            json.dumps(meta, ensure_ascii=False),
                        )
                        count += 1

        logger.info("document_indexed", document_id=document_id, entries=count)
        return count

    async def index_correction(
        self,
        document_id: str,
        correction: dict[str, Any],
    ) -> None:
        """Index a human correction as a knowledge entry."""
        pool = await self._get_pool()

        content = (
            f"Correction: field '{correction.get('field')}' "
            f"from '{correction.get('originalValue')}' "
            f"to '{correction.get('correctedValue')}'. "
            f"Reason: {correction.get('reason')}"
        )

        embedding = await self.embedding_client.embed_single(content)
        if not embedding:
            return

        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO "KnowledgeEntry"
                ("id", "documentId", "entryType", "content", "embedding", "metadata", "createdAt")
                VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW())
                """,
                document_id,
                "CORRECTION",
                content,
                str(embedding),
                json.dumps({
                    "field": correction.get("field"),
                    "entityId": correction.get("entityId"),
                    "reason": correction.get("reason"),
                }, ensure_ascii=False),
            )

        logger.info("correction_indexed", document_id=document_id, field=correction.get("field"))

    async def retrieve_context(
        self,
        query_text: str,
        unit_type: str | None = None,
        k: int = 5,
    ) -> list[dict]:
        """Retrieve top-k similar knowledge entries for RAG context.

        Returns list of entries with similarity scores.
        """
        pool = await self._get_pool()
        embedding = await self.embedding_client.embed_single(query_text)
        if not embedding:
            return []

        embedding_str = str(embedding)

        async with pool.acquire() as conn:
            # Use cosine similarity via pgvector <=> operator (distance, lower is better)
            # 1 - distance = similarity
            if unit_type:
                rows = await conn.fetch(
                    """
                    SELECT
                        "id",
                        "entryType",
                        "content",
                        "metadata",
                        1 - ("embedding" <=> $1::vector) AS similarity
                    FROM "KnowledgeEntry"
                    WHERE "metadata"::jsonb @> $2::jsonb
                    ORDER BY "embedding" <=> $1::vector
                    LIMIT $3
                    """,
                    embedding_str,
                    json.dumps({"unitType": unit_type}),
                    k,
                )
            else:
                rows = await conn.fetch(
                    """
                    SELECT
                        "id",
                        "entryType",
                        "content",
                        "metadata",
                        1 - ("embedding" <=> $1::vector) AS similarity
                    FROM "KnowledgeEntry"
                    ORDER BY "embedding" <=> $1::vector
                    LIMIT $2
                    """,
                    embedding_str,
                    k,
                )

        results = []
        for row in rows:
            similarity = float(row["similarity"])
            if similarity < 0.5:  # Filter out low-similarity results
                continue
            results.append({
                "id": row["id"],
                "entryType": row["entryType"],
                "content": row["content"],
                "metadata": row["metadata"],
                "similarity": round(similarity, 4),
            })

        logger.info("rag_context_retrieved", query_len=len(query_text), results=len(results))
        return results

    async def get_stats(self) -> dict[str, Any]:
        """Return knowledge base statistics."""
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            total = await conn.fetchval('SELECT COUNT(*) FROM "KnowledgeEntry"')
            by_type = await conn.fetch(
                'SELECT "entryType", COUNT(*) FROM "KnowledgeEntry" GROUP BY "entryType"'
            )
            documents = await conn.fetchval(
                'SELECT COUNT(DISTINCT "documentId") FROM "KnowledgeEntry"'
            )

        return {
            "totalEntries": total,
            "documentCoverage": documents,
            "byType": {row["entryType"]: row["count"] for row in by_type},
        }
