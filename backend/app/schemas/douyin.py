from pydantic import BaseModel
from typing import Optional


class DouyinParseRequest(BaseModel):
    link: str


class DouyinParseResponse(BaseModel):
    video_id: str
    title: str
    author: str
    download_url: str
    likes: int
    comments: int
    shares: int
    cover: Optional[str] = None
