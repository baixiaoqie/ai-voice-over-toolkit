from pydantic_settings import BaseSettings
from typing import List, Optional
from functools import lru_cache
import os


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI智能口播"
    PROJECT_VERSION: str = "1.0.0"
    DEBUG: bool = True

    HOST: str = "0.0.0.0"
    PORT: int = 8000

    DATABASE_URL: str = "sqlite:///./app.db"

    REDIS_URL: str = "redis://localhost:6379/0"

    OPENAI_API_KEY: Optional[str] = None
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"

    DOUBAO_API_KEY: Optional[str] = None
    DOUBAO_BASE_URL: str = "https://ark.cn-beijing.volces.com/api/v3"

    DEEPSEEK_API_KEY: Optional[str] = None
    DEEPSEEK_BASE_URL: str = "https://api.deepseek.com/v1"

    LM_STUDIO_BASE_URL: str = "http://localhost:1234/v1"

    DEFAULT_AI_PROVIDER: str = "openai"

    ZHIPUAI_API_KEY: Optional[str] = None

    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]

    # 文件和模型配置
    TEMP_DIR: str = "./temp"
    MODELS_DIR: str = "./models"
    UPLOAD_DIR: str = "./uploads"

    # ASR 配置
    ASR_MODEL_NAME: str = "sense-voice-small"
    ASR_USE_GPU: bool = False
    ASR_GPU_DEVICE_ID: int = 0

    model_config = {
        "env_file": ".env",
        "case_sensitive": True,
    }


@lru_cache()
def get_settings():
    return Settings()


settings = get_settings()


def ensure_directories():
    """确保应用运行所需的目录存在"""
    directories = [
        settings.TEMP_DIR,
        settings.MODELS_DIR,
        settings.UPLOAD_DIR
    ]
    
    for directory in directories:
        try:
            os.makedirs(directory, exist_ok=True)
        except OSError as e:
            raise RuntimeError(
                f"Failed to create directory {directory}: {e}"
            ) from e
