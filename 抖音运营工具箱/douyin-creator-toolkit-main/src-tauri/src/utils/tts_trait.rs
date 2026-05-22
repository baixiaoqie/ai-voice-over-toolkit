use async_trait::async_trait;
use serde::{Deserialize, Serialize};

/// 统一的 TTS 音色信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TTSVoice {
    pub id: String,
    pub name: String,
    pub description: String,
    pub language: String,
    pub gender: String,
}

/// 统一的 TTS 合成请求
#[derive(Debug, Clone)]
pub struct TTSSynthesizeRequest {
    pub text: String,
    pub voice_id: String,
    pub speed: f32,
    pub pitch: f32,
    pub volume: f32,
}

/// 统一的 TTS Engine trait
/// 所有 TTS 服务商都应实现此 trait
#[async_trait]
pub trait TTSEngine: Send + Sync {
    /// 获取服务商名称
    fn name(&self) -> &'static str;
    
    /// 获取可用音色列表
    async fn list_voices(&self) -> Result<Vec<TTSVoice>, String>;
    
    /// 执行语音合成，返回音频字节数据
    async fn synthesize(&self, request: TTSSynthesizeRequest) -> Result<Vec<u8>, String>;
}
