from pydantic import BaseModel
from typing import Optional, List, Dict


class SkillInfo(BaseModel):
    id: str
    name: str
    description: str
    category: str
    tags: List[str]


class RunSkillRequest(BaseModel):
    skill_id: str
    task_description: str
    enable_knowledge: Optional[bool] = False
    ai_provider: Optional[str] = None


class RunSkillResponse(BaseModel):
    skill_id: str
    skill_name: str
    task_description: str
    result: str
    knowledge_used: bool
    success: bool
