use async_trait::async_trait;
use reqwest::Client;

use std::time::Duration;
use tracing::{info, error};
use crate::utils::tts_trait::{TTSEngine, TTSVoice, TTSSynthesizeRequest};

pub struct AliyunTTSClient {
    access_key_id: String,
    access_key_secret: String,
    client: Client,
    app_key: String,
}

impl AliyunTTSClient {
    pub fn new(access_key_id: String, access_key_secret: String, app_key: String) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(30))
            .connect_timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            access_key_id,
            access_key_secret,
            client,
            app_key,
        }
    }
}

#[async_trait]
impl TTSEngine for AliyunTTSClient {
    fn name(&self) -> &'static str {
        "阿里云 TTS"
    }

    async fn list_voices(&self) -> Result<Vec<TTSVoice>, String> {
        info!("获取阿里云 TTS 音色列表 (使用预设音色)");
        
        Ok(vec![
            TTSVoice {
                id: "xiaoyun".to_string(),
                name: "小云".to_string(),
                description: "温柔甜美的女声".to_string(),
                language: "zh-CN".to_string(),
                gender: "female".to_string(),
            },
            TTSVoice {
                id: "xiaogang".to_string(),
                name: "小刚".to_string(),
                description: "成熟稳重的男声".to_string(),
                language: "zh-CN".to_string(),
                gender: "male".to_string(),
            },
            TTSVoice {
                id: "xiaoyu".to_string(),
                name: "小宇".to_string(),
                description: "活力四射的男声".to_string(),
                language: "zh-CN".to_string(),
                gender: "male".to_string(),
            },
        ])
    }

    async fn synthesize(&self, request: TTSSynthesizeRequest) -> Result<Vec<u8>, String> {
        info!("阿里云 TTS 合成: {}...", &request.text[..std::cmp::min(20, request.text.len())]);

        let request_body = serde_json::json!({
            "appkey": self.app_key,
            "text": request.text,
            "voice": request.voice_id,
            "format": "wav",
            "sample_rate": 16000,
            "speed": request.speed,
            "volume": (request.volume * 100.0) as u32,
            "pitch": request.pitch,
        });

        let response = self.client
            .post("https://nls-gateway.cn-shanghai.aliyuncs.com/stream/v1/tts")
            .header("X-NLS-AccessKeyId", &self.access_key_id)
            .header("X-NLS-SecretKey", &self.access_key_secret)
            .header("Content-Type", "application/json")
            .json(&request_body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_default();
            error!("阿里云 TTS 合成失败: {}", error_text);
            return Err(format!("TTS合成失败: {}", error_text));
        }

        let audio_bytes = response.bytes()
            .await
            .map_err(|e| format!("读取音频数据失败: {}", e))?;

        info!("阿里云 TTS 合成完成，音频大小: {} bytes", audio_bytes.len());
        Ok(audio_bytes.to_vec())
    }
}
