from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid

from .finding import FindingCard


class SessionFinding(BaseModel):
    finding_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    finding: FindingCard
    file_names: list[str] = []
    regenerated: bool = False


class Session(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    findings: list[SessionFinding] = []


class PolicyDocument(BaseModel):
    doc_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    doc_name: str
    doc_type: str = "Policy"
    domain_tags: list[str] = []
    version: Optional[str] = None
    effective_date: Optional[str] = None
    page_count: int = 0
    chunk_count: int = 0
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
