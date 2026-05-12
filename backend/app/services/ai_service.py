"""
AI 服务适配器
支持多种 AI 提供商: 豆包、OpenAI、DeepSeek、LM Studio
"""
from typing import Dict, List, Optional
from enum import Enum
from openai import OpenAI
from app.core import settings, logger


class AIProvider(str, Enum):
    OPENAI = "openai"
    DOUBAO = "doubao"
    DEEPSEEK = "deepseek"
    LM_STUDIO = "lm_studio"


ANALYSIS_PROMPT = """你是一个专业的视频文案分析师。请分析以下视频文案，识别：
1. 开头钩子（Hook）：视频开头吸引用户的部分
2. 高潮包袱（Climax）：视频中最吸引人的内容高潮
3. 结尾引导（Call to Action）：视频结尾引导用户行动的部分

请用 JSON 格式返回结果：
{{
    "hook": "开头钩子内容",
    "climax": "高潮包袱内容",
    "cta": "结尾引导内容",
    "summary": "整体文案总结"
}}

视频文案：
{text}
"""


class AIService:
    """AI 服务适配器"""
    
    def __init__(self, provider: AIProvider = None):
        self.provider = provider or AIProvider(settings.DEFAULT_AI_PROVIDER)
        self.client = self._init_client()
    
    def _init_client(self):
        """初始化 OpenAI 兼容客户端"""
        if self.provider == AIProvider.DOUBAO:
            if not settings.DOUBAO_API_KEY:
                raise ValueError("未配置豆包 API Key")
            return OpenAI(
                api_key=settings.DOUBAO_API_KEY,
                base_url=settings.DOUBAO_BASE_URL
            )
        elif self.provider == AIProvider.OPENAI:
            if not settings.OPENAI_API_KEY:
                raise ValueError("未配置 OpenAI API Key")
            return OpenAI(
                api_key=settings.OPENAI_API_KEY,
                base_url=settings.OPENAI_BASE_URL
            )
        elif self.provider == AIProvider.DEEPSEEK:
            if not settings.DEEPSEEK_API_KEY:
                raise ValueError("未配置 DeepSeek API Key")
            return OpenAI(
                api_key=settings.DEEPSEEK_API_KEY,
                base_url=settings.DEEPSEEK_BASE_URL
            )
        elif self.provider == AIProvider.LM_STUDIO:
            return OpenAI(
                api_key="not-needed",
                base_url=settings.LM_STUDIO_BASE_URL
            )
        else:
            raise ValueError(f"不支持的 AI 提供商: {self.provider}")
    
    def chat(
        self,
        messages: List[Dict],
        model: str = "gpt-4",
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> str:
        """通用聊天接口"""
        try:
            logger.info(f"使用 {self.provider} 进行 AI 对话...")
            response = self.client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"AI 调用失败: {e}")
            raise
    
    def analyze_content(self, text: str, model: str = "gpt-4") -> Dict:
        """分析视频文案结构"""
        logger.info("开始分析视频文案...")
        
        messages = [
            {"role": "user", "content": ANALYSIS_PROMPT.format(text=text)}
        ]
        
        result_text = self.chat(messages, model=model)
        
        # 尝试解析 JSON
        try:
            # 提取 JSON 部分
            import json
            import re
            json_match = re.search(r'\{.*\}', result_text, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
            else:
                result = {"raw_result": result_text}
        except Exception as e:
            logger.warning(f"解析 JSON 失败，返回原始结果: {e}")
            result = {"raw_result": result_text}
        
        logger.info("文案分析完成")
        return result
