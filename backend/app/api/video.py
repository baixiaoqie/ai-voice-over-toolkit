"""
视频相关 API
"""
import os
import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.video_processor import VideoProcessor
from app.schemas import VideoInfoResponse, VideoUploadResponse
from app.core import settings, logger

router = APIRouter(prefix="/video", tags=["视频"])


@router.post("/upload", response_model=VideoUploadResponse)
async def upload_video(file: UploadFile = File(...)):
    """上传视频文件并获取信息"""
    try:
        logger.info(f"收到视频上传请求: {file.filename}")
        
        # 保存文件
        upload_dir = Path(settings.UPLOAD_DIR)
        upload_dir.mkdir(exist_ok=True)
        
        file_id = str(uuid.uuid4())
        file_ext = Path(file.filename).suffix if file.filename else ".mp4"
        save_path = upload_dir / f"{file_id}{file_ext}"
        
        content = await file.read()
        with open(save_path, "wb") as f:
            f.write(content)
        
        # 获取视频信息
        video_info = VideoProcessor.get_video_info(str(save_path))
        
        logger.info(f"视频上传成功: {save_path}")
        return VideoUploadResponse(
            file_id=file_id,
            filename=file.filename or "unknown",
            video_info=VideoInfoResponse(**video_info)
        )
        
    except Exception as e:
        logger.error(f"视频上传失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
