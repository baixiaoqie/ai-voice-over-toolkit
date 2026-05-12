"""
任务相关 API
"""
from fastapi import APIRouter, HTTPException
from app.core.celery_app import celery_app
from app.tasks import process_video_transcription, parse_douyin_task
from app.schemas import SubmitTaskRequest, SubmitTaskResponse, TaskStatusResponse
from app.core import logger

router = APIRouter(prefix="/tasks", tags=["任务"])


@router.post("/submit", response_model=SubmitTaskResponse)
async def submit_task(request: SubmitTaskRequest):
    """提交任务"""
    try:
        logger.info(f"收到任务提交请求: {request.type}")
        
        if request.type == "video_transcription":
            task = process_video_transcription.delay(request.payload)
        elif request.type == "douyin_parse":
            task = parse_douyin_task.delay(request.payload)
        else:
            raise HTTPException(status_code=400, detail=f"不支持的任务类型: {request.type}")
        
        return SubmitTaskResponse(task_id=task.id)
        
    except Exception as e:
        logger.error(f"任务提交失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/status/{task_id}", response_model=TaskStatusResponse)
async def get_task_status(task_id: str):
    """获取任务状态"""
    try:
        task = celery_app.AsyncResult(task_id)
        
        status = task.state
        progress = 0
        result = None
        error = None
        
        if status == "PROGRESS":
            progress = task.info.get("progress", 0) if task.info else 0
        elif status == "SUCCESS":
            progress = 100
            result = task.result
        elif status == "FAILURE":
            error = str(task.info) if task.info else "未知错误"
        
        return TaskStatusResponse(
            task_id=task_id,
            status=status,
            progress=progress,
            result=result,
            error=error
        )
        
    except Exception as e:
        logger.error(f"获取任务状态失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
