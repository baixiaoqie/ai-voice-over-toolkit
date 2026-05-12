"""
视频处理任务
"""
import uuid
from pathlib import Path
from app.core.celery_app import celery_app
from app.services.video_processor import VideoProcessor
from app.services.asr_engine import ASREngine
from app.core import settings, logger


@celery_app.task(bind=True)
def process_video_transcription(self, video_path: str):
    """处理视频转写任务"""
    task_id = self.request.id or str(uuid.uuid4())
    logger.info(f"开始处理视频转写任务: {task_id}")
    
    try:
        # 更新任务进度
        self.update_state(state='PROGRESS', meta={'progress': 10})
        
        # 1. 获取视频信息
        video_info = VideoProcessor.get_video_info(video_path)
        self.update_state(state='PROGRESS', meta={'progress': 30})
        
        # 2. 提取音频
        audio_path = VideoProcessor.extract_audio(video_path)
        self.update_state(state='PROGRESS', meta={'progress': 50})
        
        # 3. 使用 ASR 引擎进行转录
        asr = ASREngine()
        transcription_text, confidence = asr.transcribe_audio(audio_path)
        self.update_state(state='PROGRESS', meta={'progress': 90})
        
        # 完成
        self.update_state(state='PROGRESS', meta={'progress': 100})
        
        return {
            'task_id': task_id,
            'video_info': video_info,
            'audio_path': audio_path,
            'transcription': transcription_text,
            'confidence': confidence
        }
        
    except Exception as e:
        logger.error(f"视频转写任务失败: {e}")
        self.update_state(state='FAILURE', meta={'error': str(e)})
        raise
