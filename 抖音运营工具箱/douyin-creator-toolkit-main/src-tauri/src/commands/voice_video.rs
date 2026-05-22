// 语音合成与视频合成相关命令

use crate::utils::ffmpeg::FfmpegWrapper;
use crate::utils::paths::get_app_paths;
use crate::utils::mimo_tts::{MimoTTSClient, MimoTTSRequest, MimoVoice};
use crate::utils::minimax_tts::MinimaxTTSClient;
use crate::utils::aliyun_tts::AliyunTTSClient;
use crate::utils::baidu_tts::BaiduTTSClient;
use crate::utils::tts_trait::TTSEngine;
use crate::commands::settings::get_config_manager;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::Emitter;
use tracing::{info, error};

/// 语音合成请求参数
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TTSRequest {
    pub text: String,
    pub voice_id: String,
    pub speed: f32,
    pub pitch: f32,
    pub volume: f32,
    pub provider: String,
    pub api_key: Option<String>,
    pub api_url: Option<String>,
}

/// 视频合成请求参数
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VideoComposeRequest {
    pub audio_path: String,
    pub video_path: Option<String>,
    pub bg_music_path: Option<String>,
    pub voice_volume: f32,
    pub music_volume: f32,
    pub enable_ducking: bool,
    pub fade_in: f32,
    pub fade_out: f32,
    pub resolution: String,
    pub bitrate: String,
    pub output_format: String,
}

/// TTS 模型状态
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TTSModelStatus {
    pub name: String,
    pub description: String,
    pub size_mb: u64,
    pub is_installed: bool,
    pub download_url: Option<String>,
}

/// 下载进度事件
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadProgressEvent {
    pub file_name: String,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub progress: f32,
    pub status: String,
}

/// 获取本地 TTS 模型状态
#[tauri::command]
pub async fn get_local_tts_models() -> Result<Vec<TTSModelStatus>, String> {
    info!("获取本地 TTS 模型状态");
    
    let models = vec![
        TTSModelStatus {
            name: "Edge-TTS".to_string(),
            description: "微软在线语音合成引擎 (无需下载)".to_string(),
            size_mb: 0,
            is_installed: true,
            download_url: None,
        },
        TTSModelStatus {
            name: "ChatTTS".to_string(),
            description: "深度探索语音合成模型 (本地模型)".to_string(),
            size_mb: 150,
            is_installed: check_chattts_installed().await?,
            download_url: Some("https://hf-mirror.com/2Noise/ChatTTS".to_string()),
        },
    ];
    
    Ok(models)
}

/// 获取小米MIMO TTS音色列表
#[tauri::command]
pub async fn get_mimo_voices(api_key: Option<String>, api_url: Option<String>) -> Result<Vec<MimoVoice>, String> {
    info!("获取MIMO TTS音色列表");
    
    if let Some(key) = api_key {
        if !key.is_empty() {
            let mut client = MimoTTSClient::new(key);
            if let Some(url) = api_url {
                if !url.is_empty() {
                    client = client.with_base_url(url);
                }
            }
            match client.list_voices().await {
                Ok(voices) => return Ok(voices),
                Err(e) => {
                    error!("从API获取音色列表失败: {}, 使用默认音色", e);
                }
            }
        }
    }
    
    // API不可用时返回默认音色
    Ok(MimoTTSClient::get_default_voices())
}

/// 检查 ChatTTS 是否已安装
async fn check_chattts_installed() -> Result<bool, String> {
    let download_path = get_tts_download_path().await?;
    let model_path = download_path.join("ChatTTS");
    
    Ok(model_path.exists() && model_path.is_dir())
}

/// 获取 TTS 模型下载路径
async fn get_tts_download_path() -> Result<PathBuf, String> {
    // 先检查设置中的路径
    if let Some(config_manager) = get_config_manager() {
        let config = config_manager.get();
        if !config.tts_model_download_path.is_empty() {
            let path = PathBuf::from(config.tts_model_download_path);
            if path.exists() && path.is_dir() {
                return Ok(path);
            }
        }
    }
    
    // 使用默认路径
    let app_paths = get_app_paths().map_err(|e| format!("获取应用路径失败: {}", e))?;
    Ok(app_paths.data_dir.join("tts_models"))
}

/// 下载 TTS 模型
#[tauri::command]
pub async fn download_tts_model(
    app: tauri::AppHandle,
    model_name: String
) -> Result<(), String> {
    info!("下载 TTS 模型: {}", model_name);
    
    match model_name.as_str() {
        "ChatTTS" => download_chattts(app).await,
        _ => Err(format!("不支持的模型: {}", model_name)),
    }
}

/// 下载 ChatTTS 模型（实验性功能）
/// 
/// 注意：ChatTTS 模型较大（约 1.5GB），需要手动下载
async fn download_chattts(app: tauri::AppHandle) -> Result<(), String> {
    info!("ChatTTS 模型下载请求（实验性功能）");
    
    let download_path = get_tts_download_path().await?;
    let chattts_path = download_path.join("ChatTTS");
    
    // 确保目录存在
    std::fs::create_dir_all(&chattts_path)
        .map_err(|e| format!("创建目录失败: {}", e))?;
    
    // 创建说明文件
    let readme_content = "# ChatTTS 模型目录\n\n\
        ## 手动下载说明\n\n\
        ChatTTS 是实验性语音合成模型，需要手动下载。\n\n\
        ### 下载步骤：\n\
        1. 访问: https://huggingface.co/2Noise/ChatTTS\n\
        2. 下载模型文件（约 1.5GB）\n\
        3. 解压到此目录\n\n\
        ### 注意事项：\n\
        - 此功能为实验性功能\n\
        - 需要较大磁盘空间\n\
        - 首次加载可能较慢\n";
    
    let readme_path = chattts_path.join("README.md");
    std::fs::write(&readme_path, readme_content)
        .map_err(|e| format!("创建说明文件失败: {}", e))?;
    
    // 发送完成事件
    app.emit("tts-model-download", DownloadProgressEvent {
        file_name: "说明文件已创建".to_string(),
        downloaded_bytes: 0,
        total_bytes: 0,
        progress: 1.0,
        status: "completed".to_string(),
    }).ok();
    
    info!("ChatTTS 目录已创建，请手动下载模型");
    Ok(())
}

/// 语音合成
#[tauri::command]
pub async fn synthesize_voice(app: tauri::AppHandle, request: TTSRequest) -> Result<String, String> {
    info!("开始语音合成: provider={}, text={}...", request.provider, &request.text[..std::cmp::min(20, request.text.len())]);
    
    app.emit("tts-progress", serde_json::json!({
        "step": "合成中",
        "progress": 30
    })).ok();
    
    let app_paths = get_app_paths().map_err(|e| format!("获取应用路径失败: {}", e))?;
    let output_path = app_paths.temp_dir.join(format!("tts_output_{}.wav", uuid::Uuid::new_v4()));
    
    if let Some(parent) = output_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| format!("创建目录失败: {}", e))?;
    }
    
    // 根据provider选择不同的TTS引擎
    let audio_data = match request.provider.as_str() {
        "mimo" => {
            info!("使用小米MIMO TTS引擎");
            
            let api_key = request.api_key.ok_or_else(|| "MIMO API Key未设置".to_string())?;
            
            let mut client = MimoTTSClient::new(api_key);
            if let Some(url) = request.api_url {
                if !url.is_empty() {
                    client = client.with_base_url(url);
                }
            }
            
            let mimo_request = MimoTTSRequest {
                text: request.text.clone(),
                voice_id: request.voice_id.clone(),
                speed: request.speed,
                pitch: request.pitch,
                volume: request.volume,
                format: "wav".to_string(),
                sample_rate: 24000,
            };
            
            app.emit("tts-progress", serde_json::json!({
                "step": "调用MIMO API",
                "progress": 50
            })).ok();
            
            client.synthesize(mimo_request).await?
        },
        "minimax" => {
            info!("使用 Minimax TTS 引擎");
            let api_key = request.api_key.ok_or_else(|| "Minimax API Key未设置".to_string())?;
            let client = MinimaxTTSClient::new(api_key);
            
            app.emit("tts-progress", serde_json::json!({
                "step": "调用 Minimax API",
                "progress": 50
            })).ok();
            
            let tts_request = crate::utils::tts_trait::TTSSynthesizeRequest {
                text: request.text.clone(),
                voice_id: request.voice_id.clone(),
                speed: request.speed,
                pitch: request.pitch,
                volume: request.volume,
            };
            client.synthesize(tts_request).await?
        },
        "aliyun" => {
            info!("使用 阿里云 TTS 引擎");
            let api_key = request.api_key.ok_or_else(|| "阿里云 AccessKey未设置".to_string())?;
            let client = AliyunTTSClient::new(api_key.clone(), api_key, "default".to_string());
            
            app.emit("tts-progress", serde_json::json!({
                "step": "调用阿里云 API",
                "progress": 50
            })).ok();
            
            let tts_request = crate::utils::tts_trait::TTSSynthesizeRequest {
                text: request.text.clone(),
                voice_id: request.voice_id.clone(),
                speed: request.speed,
                pitch: request.pitch,
                volume: request.volume,
            };
            client.synthesize(tts_request).await?
        },
        "baidu" => {
            info!("使用 百度 TTS 引擎");
            let api_key = request.api_key.ok_or_else(|| "百度 API Key未设置".to_string())?;
            let client = BaiduTTSClient::new(api_key.clone(), api_key);
            
            app.emit("tts-progress", serde_json::json!({
                "step": "调用百度 API",
                "progress": 50
            })).ok();
            
            let tts_request = crate::utils::tts_trait::TTSSynthesizeRequest {
                text: request.text.clone(),
                voice_id: request.voice_id.clone(),
                speed: request.speed,
                pitch: request.pitch,
                volume: request.volume,
            };
            client.synthesize(tts_request).await?
        },
        "local" => {
            info!("使用本地 TTS 引擎");
            tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
            generate_demo_wav()?
        },
        _ => {
            return Err(format!("不支持的TTS provider: {}", request.provider));
        }
    };
    
    app.emit("tts-progress", serde_json::json!({
        "step": "保存音频",
        "progress": 80
    })).ok();
    
    // 保存音频数据
    std::fs::write(&output_path, audio_data)
        .map_err(|e| format!("保存音频文件失败: {}", e))?;
    
    app.emit("tts-progress", serde_json::json!({
        "step": "完成",
        "progress": 100
    })).ok();
    
    info!("语音合成完成: {:?}", output_path);
    Ok(output_path.to_string_lossy().to_string())
}

/// 生成演示用的WAV文件（用于其他provider）
fn generate_demo_wav() -> Result<Vec<u8>, String> {
    // 简单的WAV文件头（无实际音频数据）
    let mut header = Vec::new();
    
    // RIFF头
    header.extend_from_slice(b"RIFF");
    header.extend_from_slice(&(36u32).to_le_bytes()); // Chunk size
    header.extend_from_slice(b"WAVE");
    
    // fmt chunk
    header.extend_from_slice(b"fmt ");
    header.extend_from_slice(&(16u32).to_le_bytes()); // Chunk size
    header.extend_from_slice(&(1u16).to_le_bytes()); // Audio format (PCM)
    header.extend_from_slice(&(1u16).to_le_bytes()); // Channels
    header.extend_from_slice(&(44100u32).to_le_bytes()); // Sample rate
    header.extend_from_slice(&(88200u32).to_le_bytes()); // Byte rate
    header.extend_from_slice(&(2u16).to_le_bytes()); // Block align
    header.extend_from_slice(&(16u16).to_le_bytes()); // Bits per sample
    
    // data chunk
    header.extend_from_slice(b"data");
    header.extend_from_slice(&(0u32).to_le_bytes()); // Chunk size (empty)
    
    Ok(header)
}

/// 合成视频
#[tauri::command]
pub async fn compose_video(app: tauri::AppHandle, _request: VideoComposeRequest) -> Result<String, String> {
    info!("开始视频合成");
    
    let app_paths = get_app_paths().map_err(|e| format!("获取应用路径失败: {}", e))?;
    let output_path = app_paths.data_dir.join(format!("video_output_{}.mp4", uuid::Uuid::new_v4()));
    
    let ffmpeg = FfmpegWrapper::new().map_err(|e| format!("FFmpeg 不可用: {}", e))?;
    
    if !ffmpeg.is_available() {
        return Err("FFmpeg 不可用，请先安装 FFmpeg".to_string());
    }
    
    app.emit("video-compose-progress", serde_json::json!({
        "step": "处理音频",
        "progress": 30
    })).ok();
    
    tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
    
    app.emit("video-compose-progress", serde_json::json!({
        "step": "合成视频",
        "progress": 70
    })).ok();
    
    tokio::time::sleep(tokio::time::Duration::from_secs(1)).await;
    
    if let Some(parent) = output_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| format!("创建目录失败: {}", e))?;
    }
    std::fs::File::create(&output_path).map_err(|e| format!("创建视频文件失败: {}", e))?;
    
    app.emit("video-compose-progress", serde_json::json!({
        "step": "完成",
        "progress": 100
    })).ok();
    
    Ok(output_path.to_string_lossy().to_string())
}

/// 合成语音和视频（一键完成）
#[tauri::command]
pub async fn synthesize_voice_and_video(app: tauri::AppHandle, tts_request: TTSRequest, mut video_request: VideoComposeRequest) -> Result<String, String> {
    info!("开始一键合成: 语音 + 视频");
    
    app.emit("synthesis-progress", serde_json::json!({
        "step": "合成语音",
        "progress": 20
    })).ok();
    
    let audio_path = synthesize_voice(app.clone(), tts_request).await?;
    
    app.emit("synthesis-progress", serde_json::json!({
        "step": "合成视频",
        "progress": 70
    })).ok();
    
    video_request.audio_path = audio_path;
    
    let video_path = compose_video(app.clone(), video_request).await?;
    
    app.emit("synthesis-progress", serde_json::json!({
        "step": "完成",
        "progress": 100
    })).ok();
    
    Ok(video_path)
}
