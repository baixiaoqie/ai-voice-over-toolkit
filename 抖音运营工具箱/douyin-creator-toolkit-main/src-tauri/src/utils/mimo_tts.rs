// 小米MIMO TTS API客户端

use reqwest::{Client, header};
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tracing::{info, error};

/// MIMO TTS音色配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MimoVoice {
    pub id: String,
    pub name: String,
    pub description: String,
    pub language: String,
    pub gender: String,
}

/// MIMO TTS请求参数
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MimoTTSRequest {
    pub text: String,
    pub voice_id: String,
    pub speed: f32,
    pub pitch: f32,
    pub volume: f32,
    pub format: String,
    pub sample_rate: u32,
}

/// MIMO TTS错误响应
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MimoErrorResponse {
    pub code: i32,
    pub message: String,
    pub request_id: Option<String>,
}

/// MIMO TTS客户端
pub struct MimoTTSClient {
    api_key: String,
    client: Client,
    base_url: String,
}

impl MimoTTSClient {
    /// 创建新的MIMO TTS客户端
    pub fn new(api_key: String) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(30))
            .connect_timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            api_key,
            client,
            base_url: "https://api.mimo.ai/v1/tts".to_string(),
        }
    }

    /// 设置自定义API基础URL
    pub fn with_base_url(mut self, base_url: String) -> Self {
        self.base_url = base_url;
        self
    }

    /// 获取可用的音色列表
    pub async fn list_voices(&self) -> Result<Vec<MimoVoice>, String> {
        info!("获取MIMO TTS音色列表");

        let response = self.client
            .get(format!("{}/voices", self.base_url))
            .header(header::AUTHORIZATION, format!("Bearer {}", self.api_key))
            .header(header::CONTENT_TYPE, "application/json")
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_else(|_| "未知错误".to_string());
            error!("获取音色列表失败: {}", error_text);
            return Err(format!("API错误: {}", error_text));
        }

        let voices: Vec<MimoVoice> = response.json()
            .await
            .map_err(|e| format!("解析响应失败: {}", e))?;

        Ok(voices)
    }

    /// 执行语音合成
    pub async fn synthesize(&self, request: MimoTTSRequest) -> Result<Vec<u8>, String> {
        info!("开始MIMO TTS合成: {}...", &request.text[..std::cmp::min(20, request.text.len())]);

        let request_body = serde_json::json!({
            "text": request.text,
            "voice_id": request.voice_id,
            "speed": request.speed,
            "pitch": request.pitch,
            "volume": request.volume,
            "format": request.format,
            "sample_rate": request.sample_rate,
        });

        let response = self.client
            .post(format!("{}/synthesize", self.base_url))
            .header(header::AUTHORIZATION, format!("Bearer {}", self.api_key))
            .header(header::CONTENT_TYPE, "application/json")
            .json(&request_body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_else(|_| "未知错误".to_string());
            error!("TTS合成失败: {}", error_text);
            
            // 尝试解析错误响应
            if let Ok(error_resp) = serde_json::from_str::<MimoErrorResponse>(&error_text) {
                return Err(format!("API错误 {}: {}", error_resp.code, error_resp.message));
            }
            
            return Err(format!("TTS合成失败: {}", error_text));
        }

        let audio_bytes = response.bytes()
            .await
            .map_err(|e| format!("读取音频数据失败: {}", e))?;

        info!("MIMO TTS合成完成，音频大小: {} bytes", audio_bytes.len());
        Ok(audio_bytes.to_vec())
    }

    /// 获取默认音色列表（用于演示，当API不可用时）
    pub fn get_default_voices() -> Vec<MimoVoice> {
        vec![
            MimoVoice {
                id: "mimo-xiaoxin".to_string(),
                name: "小新".to_string(),
                description: "活泼可爱的男声".to_string(),
                language: "zh-CN".to_string(),
                gender: "male".to_string(),
            },
            MimoVoice {
                id: "mimo-xiaomei".to_string(),
                name: "小美".to_string(),
                description: "温柔甜美的女声".to_string(),
                language: "zh-CN".to_string(),
                gender: "female".to_string(),
            },
            MimoVoice {
                id: "mimo-xiaogang".to_string(),
                name: "小刚".to_string(),
                description: "成熟稳重的男声".to_string(),
                language: "zh-CN".to_string(),
                gender: "male".to_string(),
            },
            MimoVoice {
                id: "mimo-xiaoli".to_string(),
                name: "小丽".to_string(),
                description: "知性优雅的女声".to_string(),
                language: "zh-CN".to_string(),
                gender: "female".to_string(),
            },
        ]
    }
}

use async_trait::async_trait;
use crate::utils::tts_trait::{TTSEngine, TTSVoice, TTSSynthesizeRequest};

#[async_trait]
impl TTSEngine for MimoTTSClient {
    fn name(&self) -> &'static str {
        "小米 MIMO"
    }

    async fn list_voices(&self) -> Result<Vec<TTSVoice>, String> {
        let voices = self.list_voices().await?;
        Ok(voices.into_iter().map(|v| TTSVoice {
            id: v.id,
            name: v.name,
            description: v.description,
            language: v.language,
            gender: v.gender,
        }).collect())
    }

    async fn synthesize(&self, request: TTSSynthesizeRequest) -> Result<Vec<u8>, String> {
        let mimo_request = MimoTTSRequest {
            text: request.text,
            voice_id: request.voice_id,
            speed: request.speed,
            pitch: request.pitch,
            volume: request.volume,
            format: "wav".to_string(),
            sample_rate: 24000,
        };
        self.synthesize(mimo_request).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_default_voices() {
        let voices = MimoTTSClient::get_default_voices();
        assert!(!voices.is_empty());
        assert_eq!(voices[0].id, "mimo-xiaoxin");
    }
}
