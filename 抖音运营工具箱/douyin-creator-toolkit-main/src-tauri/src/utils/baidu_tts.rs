use async_trait::async_trait;
use reqwest::Client;
use serde::Deserialize;
use std::time::Duration;
use tracing::{info, error};
use crate::utils::tts_trait::{TTSEngine, TTSVoice, TTSSynthesizeRequest};

#[derive(Debug, Deserialize)]
#[allow(dead_code)]
struct BaiduTokenResponse {
    access_token: String,
    expires_in: u64,
}

pub struct BaiduTTSClient {
    api_key: String,
    secret_key: String,
    client: Client,
}

impl BaiduTTSClient {
    pub fn new(api_key: String, secret_key: String) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(30))
            .connect_timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            api_key,
            secret_key,
            client,
        }
    }

    async fn get_access_token(&self) -> Result<String, String> {
        let url = format!(
            "https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id={}&client_secret={}",
            self.api_key, self.secret_key
        );

        let response = self.client
            .post(&url)
            .header("Content-Type", "application/json")
            .send()
            .await
            .map_err(|e| format!("获取 access_token 失败: {}", e))?;

        if !response.status().is_success() {
            return Err(format!("获取 access_token 失败: {}", response.status()));
        }

        let token_resp: BaiduTokenResponse = response.json()
            .await
            .map_err(|e| format!("解析 token 响应失败: {}", e))?;

        Ok(token_resp.access_token)
    }
}

#[async_trait]
impl TTSEngine for BaiduTTSClient {
    fn name(&self) -> &'static str {
        "百度 TTS"
    }

    async fn list_voices(&self) -> Result<Vec<TTSVoice>, String> {
        info!("获取百度 TTS 音色列表 (使用预设音色)");
        
        Ok(vec![
            TTSVoice {
                id: "0".to_string(),
                name: "度小美".to_string(),
                description: "温柔甜美的女声".to_string(),
                language: "zh-CN".to_string(),
                gender: "female".to_string(),
            },
            TTSVoice {
                id: "1".to_string(),
                name: "度小宇".to_string(),
                description: "成熟稳重的男声".to_string(),
                language: "zh-CN".to_string(),
                gender: "male".to_string(),
            },
            TTSVoice {
                id: "3".to_string(),
                name: "度夏天".to_string(),
                description: "活力四射的女声".to_string(),
                language: "zh-CN".to_string(),
                gender: "female".to_string(),
            },
            TTSVoice {
                id: "4".to_string(),
                name: "度小侃".to_string(),
                description: "幽默风趣的男声".to_string(),
                language: "zh-CN".to_string(),
                gender: "male".to_string(),
            },
        ])
    }

    async fn synthesize(&self, request: TTSSynthesizeRequest) -> Result<Vec<u8>, String> {
        info!("百度 TTS 合成: {}...", &request.text[..std::cmp::min(20, request.text.len())]);

        let access_token = self.get_access_token().await?;
        
        let url = format!(
            "https://tsn.baidu.com/text2audio?tex={}&tok={}&cuid=ai_voice_toolkit&ctp=1&lan=zh&spd={}&pit={}&vol={}&aue=6",
            urlencoding::encode(&request.text),
            access_token,
            (request.speed * 15.0) as u32,
            (request.pitch * 5.0) as u32 + 5,
            (request.volume * 15.0) as u32,
        );

        let response = self.client
            .post(&url)
            .header("Content-Type", "application/x-www-form-urlencoded")
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_default();
            error!("百度 TTS 合成失败: {}", error_text);
            return Err(format!("TTS合成失败: {}", error_text));
        }

        let content_type = response.headers()
            .get("content-type")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("");

        if content_type.contains("audio") {
            let audio_bytes = response.bytes()
                .await
                .map_err(|e| format!("读取音频数据失败: {}", e))?;
            info!("百度 TTS 合成完成，音频大小: {} bytes", audio_bytes.len());
            Ok(audio_bytes.to_vec())
        } else {
            let error_text = response.text().await.unwrap_or_default();
            Err(format!("百度 TTS 返回非音频数据: {}", error_text))
        }
    }
}
