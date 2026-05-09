import io
import uuid
from typing import Optional
from dataclasses import dataclass, field

import numpy as np
from langchain_text_splitters import RecursiveCharacterTextSplitter


POLICY_RETRIEVAL_CONFIG = {
    "top_k": 5,
    "chunk_size": 600,
    "chunk_overlap": 80,
    "max_total_tokens": 800,
    "similarity_threshold": 0.35,
}


@dataclass
class PolicyChunk:
    text: str
    doc_id: str
    doc_name: str
    doc_type: str
    score: float = 0.0


@dataclass
class PolicyMeta:
    doc_id: str
    doc_name: str
    doc_type: str
    domain_tags: list[str] = field(default_factory=list)
    version: Optional[str] = None
    effective_date: Optional[str] = None
    page_count: int = 0
    chunk_count: int = 0


class SimpleVectorStore:
    """Pure-numpy in-memory vector store — no C++ compilation required."""

    def __init__(self):
        self._ids: list[str] = []
        self._texts: list[str] = []
        self._embeddings: list[np.ndarray] = []
        self._metadatas: list[dict] = []

    def add(self, ids, documents, embeddings, metadatas):
        for id_, doc, emb, meta in zip(ids, documents, embeddings, metadatas):
            self._ids.append(id_)
            self._texts.append(doc)
            self._embeddings.append(np.array(emb, dtype=np.float32))
            self._metadatas.append(meta)

    def query(self, query_embedding, n_results, doc_ids=None):
        if not self._ids:
            return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

        q = np.array(query_embedding, dtype=np.float32)

        # Filter by doc_id if specified
        indices = range(len(self._ids))
        if doc_ids:
            indices = [i for i, m in enumerate(self._metadatas) if m.get("doc_id") in doc_ids]

        if not indices:
            return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

        emb_matrix = np.stack([self._embeddings[i] for i in indices])
        q_norm = q / (np.linalg.norm(q) + 1e-10)
        row_norms = np.linalg.norm(emb_matrix, axis=1, keepdims=True) + 1e-10
        similarities = emb_matrix / row_norms @ q_norm

        top_local = np.argsort(similarities)[::-1][:n_results]
        top_global = [list(indices)[i] for i in top_local]

        return {
            "documents": [[self._texts[i] for i in top_global]],
            "metadatas": [[self._metadatas[i] for i in top_global]],
            "distances": [[float(1.0 - similarities[i]) for i in top_local]],
        }

    def get_ids_by_doc(self, doc_id: str) -> list[str]:
        return [id_ for id_, m in zip(self._ids, self._metadatas) if m.get("doc_id") == doc_id]

    def delete(self, ids: list[str]):
        id_set = set(ids)
        keep = [i for i, id_ in enumerate(self._ids) if id_ not in id_set]
        self._ids = [self._ids[i] for i in keep]
        self._texts = [self._texts[i] for i in keep]
        self._embeddings = [self._embeddings[i] for i in keep]
        self._metadatas = [self._metadatas[i] for i in keep]


class PolicyService:
    def __init__(self):
        self._store = SimpleVectorStore()
        self._embedder = None
        self._meta: dict[str, PolicyMeta] = {}

    def _get_embedder(self):
        if self._embedder is None:
            from sentence_transformers import SentenceTransformer
            self._embedder = SentenceTransformer("all-MiniLM-L6-v2")
        return self._embedder

    def _extract_text(self, file_bytes: bytes, filename: str) -> tuple[str, int]:
        from pathlib import Path
        suffix = Path(filename).suffix.lower()
        if suffix == ".pdf":
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(file_bytes))
            pages = [page.extract_text() or "" for page in reader.pages]
            return "\n\n".join(pages), len(pages)
        elif suffix == ".docx":
            from docx import Document
            doc = Document(io.BytesIO(file_bytes))
            paras = [p.text for p in doc.paragraphs if p.text.strip()]
            return "\n".join(paras), max(1, len(paras) // 30)
        else:
            text = file_bytes.decode("utf-8", errors="replace")
            return text, max(1, len(text) // 3000)

    def ingest_policy(
        self,
        file_bytes: bytes,
        filename: str,
        doc_type: str = "Policy",
        domain_tags: list[str] | None = None,
        version: str | None = None,
        effective_date: str | None = None,
        doc_name: str | None = None,
    ) -> PolicyMeta:
        text, page_count = self._extract_text(file_bytes, filename)
        name = doc_name or filename

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=POLICY_RETRIEVAL_CONFIG["chunk_size"],
            chunk_overlap=POLICY_RETRIEVAL_CONFIG["chunk_overlap"],
        )
        chunks = splitter.split_text(text)

        doc_id = str(uuid.uuid4())
        embedder = self._get_embedder()
        embeddings = embedder.encode(chunks).tolist()

        ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
        metadatas = [{"doc_id": doc_id, "doc_name": name, "doc_type": doc_type, "chunk_index": i}
                     for i in range(len(chunks))]

        self._store.add(ids=ids, documents=chunks, embeddings=embeddings, metadatas=metadatas)

        meta = PolicyMeta(
            doc_id=doc_id,
            doc_name=name,
            doc_type=doc_type,
            domain_tags=domain_tags or [],
            version=version,
            effective_date=effective_date,
            page_count=page_count,
            chunk_count=len(chunks),
        )
        self._meta[doc_id] = meta
        return meta

    def retrieve_relevant_clauses(
        self, query: str, doc_ids: list[str], top_k: int | None = None
    ) -> list[PolicyChunk]:
        if not doc_ids:
            return []

        k = top_k or POLICY_RETRIEVAL_CONFIG["top_k"]
        embedder = self._get_embedder()
        query_embedding = embedder.encode([query])[0].tolist()

        results = self._store.query(query_embedding, n_results=k * 2, doc_ids=doc_ids)

        chunks: list[PolicyChunk] = []
        for text, meta, dist in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        ):
            score = 1.0 - dist
            if score >= POLICY_RETRIEVAL_CONFIG["similarity_threshold"]:
                chunks.append(PolicyChunk(
                    text=text,
                    doc_id=meta["doc_id"],
                    doc_name=meta["doc_name"],
                    doc_type=meta["doc_type"],
                    score=score,
                ))

        budget = POLICY_RETRIEVAL_CONFIG["max_total_tokens"] * 4
        selected, total = [], 0
        for c in chunks[:k]:
            if total + len(c.text) > budget:
                break
            selected.append(c)
            total += len(c.text)

        return selected

    def format_policy_context(self, chunks: list[PolicyChunk]) -> str:
        parts = []
        for c in chunks:
            parts.append(
                f"[Source: {c.doc_name} | Type: {c.doc_type} | Relevance: {c.score:.0%}]\n{c.text}\n---"
            )
        return "\n".join(parts)

    def delete_policy(self, doc_id: str):
        ids = self._store.get_ids_by_doc(doc_id)
        if ids:
            self._store.delete(ids)
        self._meta.pop(doc_id, None)

    def list_policies(self) -> list[PolicyMeta]:
        return list(self._meta.values())


policy_service = PolicyService()
