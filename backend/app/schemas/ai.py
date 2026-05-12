from pydantic import BaseModel
from typing import Optional, Dict


class AnalyzeRequest(BaseModel):
    text: str
    provider: Optional[str] = "openai"
    model: Optional[str] = "gpt-4"


class AnalyzeResponse(BaseModel):
    hook: Optional[str] = None
    climax: Optional[str] = None
    cta: Optional[str] = None
    summary: Optional[str] = None
    raw_result: Optional[str] = None
