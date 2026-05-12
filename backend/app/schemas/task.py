from pydantic import BaseModel
from typing import Optional, Any, Dict


class SubmitTaskRequest(BaseModel):
    type: str
    payload: Any


class SubmitTaskResponse(BaseModel):
    task_id: str


class TaskStatusResponse(BaseModel):
    task_id: str
    status: str
    progress: float
    result: Optional[Dict] = None
    error: Optional[str] = None
