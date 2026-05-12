"""
视频处理器服务
"""
import os
import uuid
import ffmpeg
from typing import Dict, Optional
from pathlib import Path
from app.core import settings, logger


class VideoProcessor:
    """视频处理类"""
    
    @staticmethod
    def get_video_info(video_path: str) -> Dict:
        """获取视频信息"""
        try:
            probe = ffmpeg.probe(video_path)
            video_stream = next((s for s in probe['streams'] if s['codec_type'] == 'video'), None)
            
            if not video_stream:
                raise ValueError("未找到视频流")
            
            info = {
                "duration": float(video_stream.get('duration', 0)),
                "width": int(video_stream.get('width', 0)),
                "height": int(video_stream.get('height', 0)),
                "codec": video_stream.get('codec_name', ''),
                "format": probe.get('format', {}).get('format_name', '')
            }
            
            logger.info(f"获取视频信息成功: {info}")
            return info
        except Exception as e:
            logger.error(f"获取视频信息失败: {e}")
            raise
    
    @staticmethod
    def extract_audio(video_path: str, output_path: Optional[str] = None) -> str:
        """提取音频为 16kHz WAV"""
        if not output_path:
            temp_dir = Path(settings.TEMP_DIR)
            temp_dir.mkdir(exist_ok=True)
            output_path = str(temp_dir / f"{uuid.uuid4()}.wav")
        
        try:
            logger.info(f"开始提取音频: {video_path} -> {output_path}")
            
            (
                ffmpeg
                .input(video_path)
                .output(
                    output_path,
                    acodec='pcm_s16le',
                    ar=16000,
                    ac=1,
                    map='a'
                )
                .overwrite_output()
                .quiet()
                .run()
            )
            
            logger.info(f"音频提取成功: {output_path}")
            return output_path
        except Exception as e:
            logger.error(f"音频提取失败: {e}")
            raise
