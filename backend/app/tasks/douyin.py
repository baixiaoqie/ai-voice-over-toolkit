"""
抖音处理任务
"""
import uuid
from app.core.celery_app import celery_app
from app.services.douyin_parser import parse_douyin_link
from app.core import logger


@celery_app.task(bind=True)
def parse_douyin_task(self, link: str):
    """处理抖音链接解析任务"""
    task_id = self.request.id or str(uuid.uuid4())
    logger.info(f"开始处理抖音解析任务: {task_id}")
    
    try:
        self.update_state(state='PROGRESS', meta={'progress': 50})
        
        result = parse_douyin_link(link)
        
        self.update_state(state='PROGRESS', meta={'progress': 100})
        
        return {
            'task_id': task_id,
            'result': result
        }
        
    except Exception as e:
        logger.error(f"抖音解析任务失败: {e}")
        self.update_state(state='FAILURE', meta={'error': str(e)})
        raise
