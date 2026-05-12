"""
抖音相关 API
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.douyin_parser import parse_douyin_link
from app.schemas import DouyinParseRequest, DouyinParseResponse
from app.core import logger

router = APIRouter(prefix="/douyin", tags=["抖音"])


@router.post("/parse", response_model=DouyinParseResponse)
async def parse_link(request: DouyinParseRequest):
    """解析抖音分享链接"""
    try:
        logger.info(f"收到解析请求: {request.link[:50]}...")
        result = parse_douyin_link(request.link)
        return DouyinParseResponse(**result)
    except Exception as e:
        logger.error(f"解析链接失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
