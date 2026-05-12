from pydantic import BaseModel
from typing import Optional


class VideoInfoResponse(BaseModel):
    duration: float
    width: int
    height: int
    codec: str
    format: str


class VideoUploadResponse(BaseModel):
    file_id: str
    filename: str
    video_info: VideoInfoResponse
