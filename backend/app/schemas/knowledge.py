from pydantic import BaseModel
from typing import Optional, List, Dict


class DocumentUploadResponse(BaseModel):
    document_id: str
    filename: str
    content_length: int
    success: bool


class SearchQuery(BaseModel):
    query: str
    top_k: Optional[int] = 5


class SearchResult(BaseModel):
    document_id: str
    title: str
    snippet: str
    similarity: float
    category: str


class DocumentInfo(BaseModel):
    id: str
    name: str
    category: str
    created_at: Optional[str] = None
    content_length: int
