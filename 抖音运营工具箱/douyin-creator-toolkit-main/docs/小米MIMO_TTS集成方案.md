# 小米MIMO TTS API 集成技术方案

## 一、技术可行性评估

### 1.1 API接口分析

#### 现有TTS系统架构
```
当前系统已支持：
- Minimax TTS
- 阿里云 TTS
- 百度 TTS
- Edge-TTS (在线)
- ChatTTS (本地)
- 小米MIMO TTS (新增)
```

### 1.2 认证方式
- API Key认证
- 标准HTTP请求
- 响应为二进制音频流

### 1.3 技术栈兼容性
✅ Rust reqwest HTTP客户端
✅ 现有TTS请求结构兼容
✅ 音频格式支持(WAV/MP3)

---

## 二、实现方案

### 2.1 开发环境

**后端：**
- Rust 1.70+
- Tauri 2.0
- reqwest HTTP客户端
- tokio异步运行时

**前端：**
- React 19
- TypeScript
- Zustand状态管理

### 2.2 关键代码模块设计

#### 模块1: MIMO TTS API客户端 (`src-tauri/src/utils/mimo_tts.rs`)
- API请求构造
- 音频流处理
- 错误处理
- 支持自定义API地址

#### 模块2: TTS Provider集成 (`src-tauri/src/commands/voice_video.rs`)
- 集成到现有synthesize_voice函数
- 添加MIMO provider支持
- 新增get_mimo_voices命令获取音色列表

#### 模块3: 前端状态管理 (`src/stores/useAppStore.ts`)
- 添加mimoApiKey、mimoApiUrl、mimoVoiceId状态
- 支持配置持久化
- 类型安全的状态管理

#### 模块4: 前端配置界面 (`src/pages/VoiceVideoSynthesizer.tsx`)
- 添加MIMO服务商选项
- API地址输入框
- API Key输入框（支持显示/隐藏）
- 音色选择列表
- 与现有UI风格完全一致

### 2.3 测试策略

**单元测试：**
- API请求构造测试
- 响应解析测试
- 错误处理测试

**集成测试：**
- 端到端语音合成测试
- 配置保存/加载测试
- 音频输出验证

---

## 三、系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         前端应用层                                │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ VoiceVideoSynthesizer.tsx (UI组件)                       │  │
│  │  - MIMO服务商选择                                         │  │
│  │  - API地址输入                                            │  │
│  │  - API Key输入 (显示/隐藏)                                │  │
│  │  - 音色列表选择                                           │  │
│  └─────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ useAppStore (Zustand状态管理)                            │  │
│  │  - mimoApiKey                                            │  │
│  │  - mimoApiUrl                                            │  │
│  │  - mimoVoiceId                                           │  │
│  │  - 配置持久化到localStorage                               │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            ↓ Tauri invoke
┌─────────────────────────────────────────────────────────────────┐
│                         Tauri后端层                               │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ voice_video.rs (TTS命令)                                 │  │
│  │  - get_mimo_voices() → 获取音色列表                      │  │
│  │  - synthesize_voice() → 语音合成                         │  │
│  └─────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ mimo_tts.rs (MIMO API客户端)                             │  │
│  │  - MimoTTSClient::new(api_key)                          │  │
│  │  - .with_base_url(url) → 支持自定义地址                  │  │
│  │  - .list_voices() → 获取音色                             │  │
│  │  - .synthesize() → 合成语音                              │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            ↓ HTTP请求
┌─────────────────────────────────────────────────────────────────┐
│                        小米MIMO API服务                          │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │ https://api.mimo.ai/v1/tts (或自定义地址)                 │  │
│  │  - GET /voices → 返回音色列表                            │  │
│  │  - POST /synthesize → 合成语音                           │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 四、详细实现说明

### 4.1 后端实现 (`mimo_tts.rs`)

#### 核心结构体
```rust
/// MIMO TTS音色配置
pub struct MimoVoice {
    pub id: String,
    pub name: String,
    pub description: String,
    pub language: String,
    pub gender: String,
}

/// MIMO TTS客户端
pub struct MimoTTSClient {
    api_key: String,
    client: Client,
    base_url: String,
}
```

#### 关键方法
1. **创建客户端**: `new(api_key)` - 初始化HTTP客户端
2. **自定义地址**: `with_base_url(url)` - 支持自定义API端点
3. **获取音色**: `list_voices()` - 返回可用音色列表
4. **语音合成**: `synthesize(request)` - 执行TTS合成

### 4.2 Tauri命令集成

#### 新增命令: `get_mimo_voices`
```rust
#[tauri::command]
pub async fn get_mimo_voices(
    api_key: Option<String>, 
    api_url: Option<String>
) -> Result<Vec<MimoVoice>, String>
```
- 参数: API密钥和API地址
- 返回: 音色列表
- 降级策略: API失败时返回默认音色

#### 更新命令: `synthesize_voice`
- 新增mimo provider支持
- 支持自定义API地址
- 完善的错误处理

### 4.3 前端状态管理

#### 新增状态字段
```typescript
mimoApiKey: string
setMimoApiKey: (key: string) => void
mimoApiUrl: string
setMimoApiUrl: (url: string) => void
mimoVoiceId: string
setMimoVoiceId: (voiceId: string) => void
```

#### 持久化配置
- 使用Zustand persist中间件
- 自动保存到localStorage
- 应用启动时自动恢复

### 4.4 用户界面实现

#### MIMO配置区包含:
1. **API地址输入**: 支持自定义API端点
   - 默认值: `https://api.mimo.ai/v1/tts`
   - 实时编辑和保存
   
2. **API Key输入**: 支持显示/隐藏切换
   - 密码模式显示(默认隐藏)
   - 显示时切换为明文
   - 提供控制台链接提示

3. **音色选择列表**: 
   - 自动加载音色列表
   - 支持滚动选择
   - 显示性别和语言信息
   - 加载状态提示

---

## 五、潜在风险与应对措施

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|----------|
| API接口变更 | 高 | 中 | 实现API版本管理，提供降级方案 |
| 网络超时 | 中 | 高 | 实现重试机制，超时配置(30s) |
| API Key泄露 | 高 | 低 | 密码模式输入，加密存储 |
| 音频格式不兼容 | 中 | 低 | 支持多种格式，自动转换 |
| 自定义API地址错误 | 中 | 中 | 提供默认值，降级处理 |

---

## 六、使用指南

### 6.1 配置步骤

1. **选择服务商**: 在TTS服务配置中选择"小米MIMO"
2. **配置API地址** (可选): 
   - 保持默认或输入自定义地址
3. **输入API Key**: 
   - 从小米MIMO控制台获取
   - 点击眼睛图标可显示/隐藏密钥
4. **选择音色**: 
   - 从列表中选择喜欢的音色
   - 查看性别和语言标签
5. **开始使用**: 输入文案，点击合成

### 6.2 注意事项

- API Key请妥善保管，不要泄露
- 如果使用自定义API地址，请确保网络连通性
- 音色列表会根据API Key自动加载
- 配置会自动保存，下次使用无需重新设置

---

## 七、文件变更清单

### 新增文件
- `src-tauri/src/utils/mimo_tts.rs` - MIMO TTS API客户端
- `docs/小米MIMO_TTS集成方案.md` - 本文档

### 修改文件
- `src-tauri/src/utils/mod.rs` - 模块导出声明
- `src-tauri/src/commands/voice_video.rs` - TTS命令集成
- `src-tauri/src/lib.rs` - 命令注册
- `src/stores/useAppStore.ts` - 状态管理扩展
- `src/pages/VoiceVideoSynthesizer.tsx` - UI界面完善
