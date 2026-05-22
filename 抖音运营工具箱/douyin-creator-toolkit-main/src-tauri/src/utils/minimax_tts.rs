use async_trait::async_trait;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tracing::{info, error};
use crate::utils::tts_trait::{TTSEngine, TTSVoice, TTSSynthesizeRequest};

#[derive(Debug, Clone, Serialize, Deserialize)]
struct MinimaxVoice {
    voice_id: String,
    voice_name: String,
    description: Option<String>,
    language: Option<String>,
    gender: Option<String>,
}

pub struct MinimaxTTSClient {
    api_key: String,
    client: Client,
    base_url: String,
}

impl MinimaxTTSClient {
    pub fn new(api_key: String) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(30))
            .connect_timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            api_key,
            client,
            base_url: "https://api.minimax.chat".to_string(),
        }
    }

    pub fn with_base_url(mut self, base_url: String) -> Self {
        self.base_url = base_url;
        self
    }
}

#[async_trait]
impl TTSEngine for MinimaxTTSClient {
    fn name(&self) -> &'static str {
        "Minimax"
    }

    async fn list_voices(&self) -> Result<Vec<TTSVoice>, String> {
        info!("获取 Minimax TTS 音色列表");
        
        let response = self.client
            .get(format!("{}/v1/t2a_v2/voices", self.base_url))
            .header("Authorization", format!("Bearer {}", self.api_key))
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_default();
            error!("获取 Minimax 音色列表失败: {}", error_text);
            return Err(format!("API错误: {}", error_text));
        }

        let voices: Vec<MinimaxVoice> = response.json()
            .await
            .map_err(|e| format!("解析响应失败: {}", e))?;

        Ok(voices.into_iter().map(|v| TTSVoice {
            id: v.voice_id,
            name: v.voice_name,
            description: v.description.unwrap_or_default(),
            language: v.language.unwrap_or_else(|| "zh-CN".to_string()),
            gender: v.gender.unwrap_or_else(|| "unknown".to_string()),
        }).collect())
    }

    async fn synthesize(&self, request: TTSSynthesizeRequest) -> Result<Vec<u8>, String> {
        info!("Minimax TTS 合成: {}...", &request.text[..std::cmp::min(20, request.text.len())]);

        let request_body = serde_json::json!({
            "model": "speech-01",
            "text": request.text,
            "voice_setting": {
                "voice_id": request.voice_id,
                "speed": request.speed,
                "pitch": request.pitch,
                "vol": request.volume,
            },
            "audio_setting": {
                "sample_rate": 32000,
                "format": "wav",
            },
        });

        let response = self.client
            .post(format!("{}/v1/t2a_v2", self.base_url))
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&request_body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_default();
            error!("Minimax TTS 合成失败: {}", error_text);
            return Err(format!("TTS合成失败: {}", error_text));
        }

        let audio_bytes = response.bytes()
            .await
            .map_err(|e| format!("读取音频数据失败: {}", e))?;

        info!("Minimax TTS 合成完成，音频大小: {} bytes", audio_bytes.len());
        Ok(audio_bytes.to_vec())
    }
}
