"""
AI 相关 API
"""
from fastapi import APIRouter, HTTPException
from app.services.ai_service import AIService, AIProvider
from app.schemas import AnalyzeRequest, AnalyzeResponse
from app.core import logger

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_content(request: AnalyzeRequest):
    """分析视频文案结构"""
    try:
        logger.info(f"收到分析请求: 长度={len(request.text)}")
        
        provider = AIProvider(request.provider) if request.provider else None
        ai_service = AIService(provider=provider)
        
        result = ai_service.analyze_content(
            text=request.text,
            model=request.model
        )
        
        return AnalyzeResponse(**result)
        
    except Exception as e:
        logger.error(f"AI 分析失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
