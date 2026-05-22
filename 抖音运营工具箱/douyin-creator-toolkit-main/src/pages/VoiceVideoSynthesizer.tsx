import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Mic, Music, Video, Play, Settings, FileAudio, Server, Cloud, Radio, Eye, EyeOff, Download, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { useAppStore, TTSModelStatus, MimoVoice } from "@/stores/useAppStore";
import { open } from "@tauri-apps/plugin-dialog";

type TTSProvider = "minimax" | "aliyun" | "baidu" | "mimo" | "local";
type LocalTTSModel = "Edge-TTS" | "ChatTTS";

interface VoicePreset {
  id: string;
  name: string;
  description: string;
}

const voicePresets: VoicePreset[] = [
  { id: "1", name: "专业男声", description: "沉稳、正式的商务风格" },
  { id: "2", name: "温柔女声", description: "亲切、自然的解说风格" },
  { id: "3", name: "活力男声", description: "激情、活力的营销风格" },
  { id: "4", name: "知性女声", description: "优雅、智慧的知识分享风格" },
  { id: "5", name: "沉稳男声", description: "庄重、大气的品牌风格" },
];

const bgMusicPresets = [
  { id: "1", name: "欢快节奏", duration: "2:30" },
  { id: "2", name: "优雅钢琴", duration: "3:15" },
  { id: "3", name: "科技电子", duration: "2:45" },
  { id: "4", name: "温馨轻柔", duration: "3:00" },
  { id: "5", name: "动感鼓点", duration: "2:20" },
];

const ttsProviders = [
  { value: "minimax" as TTSProvider, label: "Minimax", desc: "Minimax AI TTS 服务", requiresApiKey: true },
  { value: "aliyun" as TTSProvider, label: "阿里云 TTS", desc: "阿里云智能语音合成", requiresApiKey: true },
  { value: "baidu" as TTSProvider, label: "百度 TTS", desc: "百度智能语音合成", requiresApiKey: true },
  { value: "mimo" as TTSProvider, label: "小米 MIMO", desc: "小米MIMO智能语音合成", requiresApiKey: true },
  { value: "local" as TTSProvider, label: "本地模型", desc: "Edge-TTS / ChatTTS 本地合成", requiresApiKey: false },
];

export function VoiceVideoSynthesizer() {
  const [scriptText, setScriptText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("1");
  const [selectedMusic, setSelectedMusic] = useState<string | null>(null);
  const [voiceVolume, setVoiceVolume] = useState(0.8);
  const [musicVolume, setMusicVolume] = useState(0.3);
  const [enableDucking, setEnableDucking] = useState(true);
  const [fadeIn, setFadeIn] = useState(2);
  const [fadeOut, setFadeOut] = useState(2);
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [resolution, setResolution] = useState("1080p");
  const [bitrate, setBitrate] = useState("8 Mbps");
  const [outputFormat, setOutputFormat] = useState("mp4");
  
  // TTS 本地模型状态
  const [edgeTtsStatus, setEdgeTtsStatus] = useState<TTSModelStatus | null>(null);
  const [chatTtsStatus, setChatTtsStatus] = useState<TTSModelStatus | null>(null);
  const [loadingModels, setLoadingModels] = useState(true);
  
  // 从 store 获取 TTS 配置
  const {
    ttsProvider,
    setTtsProvider,
    minimaxApiKey,
    setMinimaxApiKey,
    aliyunApiKey,
    setAliyunApiKey,
    baiduApiKey,
    setBaiduApiKey,
    mimoApiKey,
    setMimoApiKey,
    mimoApiUrl,
    setMimoApiUrl,
    mimoVoiceId,
    setMimoVoiceId,
    localTtsModel,
    setLocalTtsModel,
    ttsSpeed,
    setTtsSpeed,
    ttsPitch,
    setTtsPitch,
    ttsVolume,
    setTtsVolume,
  } = useAppStore();

  // MIMO 音色列表
  const [mimoVoices, setMimoVoices] = useState<MimoVoice[]>([]);
  const [loadingMimoVoices, setLoadingMimoVoices] = useState(false);
  
  // 显示/隐藏 API Key
  const [showMinimaxKey, setShowMinimaxKey] = useState(false);
  const [showAliyunKey, setShowAliyunKey] = useState(false);
  const [showBaiduKey, setShowBaiduKey] = useState(false);
  const [showMimoKey, setShowMimoKey] = useState(false);
  
  const { toast } = useToast();
  
  // 检查本地 TTS 模型状态
  useEffect(() => {
    checkLocalTTSModels();
  }, []);

  // 加载 MIMO 音色列表
  useEffect(() => {
    if (ttsProvider === "mimo" && mimoApiKey) {
      loadMimoVoices();
    } else if (ttsProvider === "mimo") {
      // 没有 API Key 时加载默认音色
      setMimoVoices(MimoTTSClient_get_default_voices());
    }
  }, [ttsProvider, mimoApiKey]);

  // 加载 MIMO 音色的函数
  const loadMimoVoices = async () => {
    if (!mimoApiKey) return;
    
    setLoadingMimoVoices(true);
    try {
      const voices = await invoke<MimoVoice[]>("get_mimo_voices", { 
        apiKey: mimoApiKey,
        apiUrl: mimoApiUrl 
      });
      setMimoVoices(voices);
    } catch (error) {
      console.error("加载 MIMO 音色失败:", error);
      // 加载默认音色
      setMimoVoices(MimoTTSClient_get_default_voices());
    } finally {
      setLoadingMimoVoices(false);
    }
  };

  // 模拟的默认音色函数
  const MimoTTSClient_get_default_voices = (): MimoVoice[] => [
    { id: "mimo-xiaoxin", name: "小新", description: "活泼可爱的男声", language: "zh-CN", gender: "male" },
    { id: "mimo-xiaomei", name: "小美", description: "温柔甜美的女声", language: "zh-CN", gender: "female" },
    { id: "mimo-xiaogang", name: "小刚", description: "成熟稳重的男声", language: "zh-CN", gender: "male" },
    { id: "mimo-xiaoli", name: "小丽", description: "知性优雅的女声", language: "zh-CN", gender: "female" },
  ];
  
  const checkLocalTTSModels = async () => {
    setLoadingModels(true);
    try {
      const models = await invoke<TTSModelStatus[]>("get_local_tts_models");
      
      const edgeTts = models.find((m) => m.name === "Edge-TTS");
      const chatTts = models.find((m) => m.name === "ChatTTS");
      
      if (edgeTts) {
        setEdgeTtsStatus({
          name: edgeTts.name,
          description: edgeTts.description,
          size_mb: edgeTts.size_mb,
          is_installed: edgeTts.is_installed,
        });
      }
      if (chatTts) {
        setChatTtsStatus({
          name: chatTts.name,
          description: chatTts.description,
          size_mb: chatTts.size_mb,
          is_installed: chatTts.is_installed,
        });
      }
    } catch (error) {
      console.error("检查 TTS 模型失败:", error);
      // 出错时使用模拟数据
      setEdgeTtsStatus({
        name: "Edge-TTS",
        description: "微软语音合成引擎",
        size_mb: 5,
        is_installed: true,
      });
      setChatTtsStatus({
        name: "ChatTTS",
        description: "深度探索语音合成模型",
        size_mb: 150,
        is_installed: false,
      });
    } finally {
      setLoadingModels(false);
    }
  };
  
  const downloadTTSModel = async (model: LocalTTSModel) => {
    toast({
      title: "开始下载",
      description: `正在下载 ${model}...`,
    });
    
    try {
      await invoke("download_tts_model", { modelName: model });
      
      if (model === "Edge-TTS") {
        setEdgeTtsStatus({ ...edgeTtsStatus!, is_installed: true });
      } else {
        setChatTtsStatus({ ...chatTtsStatus!, is_installed: true });
      }
      
      toast({
        title: "下载成功",
        description: `${model} 已安装完成`,
      });
    } catch (error) {
      toast({
        title: "下载失败",
        description: String(error),
        variant: "error",
      });
    }
  };

  const handleUploadCustomMusic = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{ name: "音频文件", extensions: ["mp3", "wav", "m4a", "aac"] }]
      });
      if (selected && typeof selected === "string") {
        const fileName = selected.split(/[\\/]/).pop() || selected;
        setSelectedMusic(selected);
        toast({ title: "音乐已选择", description: fileName });
      }
    } catch (error) {
      console.error("音乐上传失败:", error);
      toast({ title: "上传失败", description: String(error), variant: "error" });
    }
  };

  const handleSelectVideo = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{ name: "视频文件", extensions: ["mp4", "mov", "avi", "mkv"] }]
      });
      if (selected && typeof selected === "string") {
        const fileName = selected.split(/[\\/]/).pop() || selected;
        setSelectedVideo(selected);
        toast({ title: "视频已选择", description: fileName });
      }
    } catch (error) {
      console.error("视频选择失败:", error);
      toast({ title: "选择失败", description: String(error), variant: "error" });
    }
  };

  const handleSynthesize = async () => {
    if (!scriptText.trim()) {
      toast({ title: "请输入文案内容", variant: "error" });
      return;
    }

    // 验证 API Key
    if (ttsProvider === "mimo" && !mimoApiKey) {
      toast({ title: "请先设置小米 MIMO API Key", variant: "error" });
      return;
    }

    setIsProcessing(true);
    setStatus("正在合成语音...");

    try {
      // 获取 API key
      let apiKey: string | undefined;
      let apiUrl: string | undefined;
      let voiceIdToUse = selectedVoice;
      
      if (ttsProvider === "minimax") {
        apiKey = minimaxApiKey || undefined;
      } else if (ttsProvider === "aliyun") {
        apiKey = aliyunApiKey || undefined;
      } else if (ttsProvider === "baidu") {
        apiKey = baiduApiKey || undefined;
      } else if (ttsProvider === "mimo") {
        apiKey = mimoApiKey || undefined;
        apiUrl = mimoApiUrl || undefined;
        voiceIdToUse = mimoVoiceId; // 使用 MIMO 的音色
      }

      // 构建 TTS 请求
      const ttsRequest = {
        text: scriptText,
        voiceId: voiceIdToUse,
        speed: ttsSpeed,
        pitch: ttsPitch,
        volume: ttsVolume,
        provider: ttsProvider,
        apiKey: apiKey,
        apiUrl: apiUrl,
      };

      // 构建视频合成请求
      const videoRequest = {
        audioPath: "",
        videoPath: selectedVideo || undefined,
        bgMusicPath: selectedMusic || undefined,
        voiceVolume: voiceVolume,
        musicVolume: musicVolume,
        enableDucking: enableDucking,
        fadeIn: fadeIn,
        fadeOut: fadeOut,
        resolution: resolution,
        bitrate: bitrate,
        outputFormat: outputFormat,
      };

      // 调用一键合成 API
      const videoPath = await invoke("synthesize_voice_and_video", {
        ttsRequest,
        videoRequest,
      });

      toast({ 
        title: "合成成功", 
        description: `视频已保存到: ${videoPath}` 
      });
    } catch (error) {
      console.error("合成失败:", error);
      toast({ 
        title: "合成失败", 
        description: String(error), 
        variant: "error" 
      });
    } finally {
      setIsProcessing(false);
      setStatus("");
    }
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto">
      {/* 页面标题 */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
          语音合成与视频合成
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400">
          第二阶段功能 - 将文案转换为专业的口播视频
        </p>
      </div>

      {/* 主要内容区域 */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左侧：文案编辑与语音合成 */}
        <div className="lg:col-span-1 space-y-6">
          {/* 文案输入 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Mic className="w-5 h-5 text-blue-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">文案输入</h3>
            </div>
            <textarea
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              placeholder="请输入要合成的口播文案..."
              className="w-full h-40 p-3 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 resize-none"
            />
            <div className="mt-2 text-xs text-zinc-400">
              {scriptText.length} 字符
            </div>
          </Card>

          {/* 音色选择 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <FileAudio className="w-5 h-5 text-green-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">音色选择</h3>
            </div>
            <div className="space-y-2">
              {voicePresets.map((voice) => (
                <button
                  key={voice.id}
                  onClick={() => setSelectedVoice(voice.id)}
                  className={cn(
                    "w-full p-3 rounded-lg text-left transition-all",
                    selectedVoice === voice.id
                      ? "bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800"
                      : "bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                  )}
                >
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">{voice.name}</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">{voice.description}</div>
                </button>
              ))}
            </div>
          </Card>

          {/* TTS 参数 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-orange-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">语音参数</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-zinc-600 dark:text-zinc-400">语速</span>
                  <span className="text-zinc-900 dark:text-zinc-100">{ttsSpeed.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.1}
                  value={ttsSpeed}
                  onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-zinc-600 dark:text-zinc-400">音调</span>
                  <span className="text-zinc-900 dark:text-zinc-100">{ttsPitch.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.1}
                  value={ttsPitch}
                  onChange={(e) => setTtsPitch(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-zinc-600 dark:text-zinc-400">基础音量</span>
                  <span className="text-zinc-900 dark:text-zinc-100">{ttsVolume.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.1}
                  value={ttsVolume}
                  onChange={(e) => setTtsVolume(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* 中间：TTS 配置与音频处理 */}
        <div className="lg:col-span-1 space-y-6">
          {/* TTS 服务配置 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Cloud className="w-5 h-5 text-purple-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">TTS 服务配置</h3>
            </div>
            
            {/* 服务商选择 */}
            <div className="space-y-2 mb-4">
              {ttsProviders.map((item) => (
                <button
                  key={item.value}
                  onClick={() => setTtsProvider(item.value)}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-lg transition-all duration-200",
                    ttsProvider === item.value
                      ? "bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800"
                      : "bg-zinc-50 dark:bg-zinc-800/50 border border-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  )}
                >
                  <div className="flex items-center gap-2">
                    {item.value === "local" ? (
                      <Radio className="w-4 h-4 text-zinc-500" />
                    ) : (
                      <Server className="w-4 h-4 text-zinc-500" />
                    )}
                    <div className="text-left">
                      <p className={cn(
                        "font-medium text-[14px]",
                        ttsProvider === item.value ? "text-purple-600 dark:text-purple-400" : "text-zinc-700 dark:text-zinc-300"
                      )}>
                        {item.label}
                      </p>
                      <p className="text-[12px] text-zinc-400 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  {ttsProvider === item.value && (
                    <div className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* API Key 配置 */}
            {ttsProvider === "minimax" && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">Minimax API Key</label>
                <div className="relative">
                  <Input
                    type={showMinimaxKey ? "text" : "password"}
                    placeholder="输入 Minimax API Key..."
                    value={minimaxApiKey}
                    onChange={(e) => setMinimaxApiKey(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMinimaxKey(!showMinimaxKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  >
                    {showMinimaxKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-zinc-400">
                  从 <a href="https://platform.minimaxi.com" target="_blank" rel="noopener noreferrer" className="text-purple-500 hover:underline">Minimax 控制台</a> 获取 API Key
                </p>
              </div>
            )}

            {ttsProvider === "aliyun" && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">阿里云 AccessKey</label>
                <div className="relative">
                  <Input
                    type={showAliyunKey ? "text" : "password"}
                    placeholder="输入阿里云 AccessKey..."
                    value={aliyunApiKey}
                    onChange={(e) => setAliyunApiKey(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAliyunKey(!showAliyunKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  >
                    {showAliyunKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-zinc-400">
                  从 <a href="https://help.aliyun.com/zh/wyk" target="_blank" rel="noopener noreferrer" className="text-purple-500 hover:underline">阿里云控制台</a> 获取 AccessKey
                </p>
              </div>
            )}

            {ttsProvider === "baidu" && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">百度 API Key</label>
                <div className="relative">
                  <Input
                    type={showBaiduKey ? "text" : "password"}
                    placeholder="输入百度 API Key..."
                    value={baiduApiKey}
                    onChange={(e) => setBaiduApiKey(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowBaiduKey(!showBaiduKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  >
                    {showBaiduKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-zinc-400">
                  从 <a href="https://console.bce.baidu.com/ai" target="_blank" rel="noopener noreferrer" className="text-purple-500 hover:underline">百度智能云控制台</a> 获取 API Key
                </p>
              </div>
            )}

            {ttsProvider === "mimo" && (
              <div className="space-y-4">
                {/* MIMO API 地址 */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">小米 MIMO API 地址</label>
                  <div>
                    <Input
                      type="text"
                      placeholder="https://api.mimo.ai/v1/tts"
                      value={mimoApiUrl}
                      onChange={(e) => setMimoApiUrl(e.target.value)}
                    />
                  </div>
                  <p className="text-xs text-zinc-400">
                    MIMO TTS 服务地址，默认使用官方地址
                  </p>
                </div>

                {/* MIMO API Key */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">小米 MIMO API Key</label>
                  <div className="relative">
                    <Input
                      type={showMimoKey ? "text" : "password"}
                      placeholder="输入小米 MIMO API Key..."
                      value={mimoApiKey}
                      onChange={(e) => setMimoApiKey(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowMimoKey(!showMimoKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                    >
                      {showMimoKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-400">
                    从 <a href="https://mimo.ai" target="_blank" rel="noopener noreferrer" className="text-purple-500 hover:underline">小米 MIMO 控制台</a> 获取 API Key
                  </p>
                </div>

                {/* MIMO 音色选择 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">音色选择</label>
                  {loadingMimoVoices ? (
                    <div className="flex items-center gap-2 text-zinc-400 text-sm">
                      <div className="animate-spin w-4 h-4 border-2 border-zinc-300 border-t-purple-500 rounded-full" />
                      加载音色列表...
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {mimoVoices.map((voice) => (
                        <div
                          key={voice.id}
                          onClick={() => setMimoVoiceId(voice.id)}
                          className={cn(
                            "p-3 rounded-lg border transition-all cursor-pointer",
                            mimoVoiceId === voice.id
                              ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                              : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">{voice.name}</span>
                              <span className="ml-2 text-xs text-zinc-400">
                                {voice.gender === "male" ? "男声" : "女声"} · {voice.language}
                              </span>
                            </div>
                            {mimoVoiceId === voice.id && (
                              <div className="w-2 h-2 rounded-full bg-purple-500" />
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{voice.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {ttsProvider === "local" && (
              <div className="space-y-4">
                <label className="text-sm font-medium text-zinc-600 dark:text-zinc-400 block">本地 TTS 模型</label>
                
                {loadingModels ? (
                  <div className="flex items-center gap-2 text-zinc-400 text-sm">
                    <div className="animate-spin w-4 h-4 border-2 border-zinc-300 border-t-purple-500 rounded-full" />
                    检查模型状态...
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Edge-TTS */}
                    <div 
                      className={cn(
                        "p-3 rounded-lg border transition-all cursor-pointer",
                        localTtsModel === "Edge-TTS" 
                          ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                          : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                      )}
                      onClick={() => edgeTtsStatus?.is_installed && setLocalTtsModel("Edge-TTS")}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">Edge-TTS</span>
                          {edgeTtsStatus?.is_installed ? (
                            <span className="flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              已安装
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-full">
                              <AlertCircle className="w-3 h-3" />
                              未安装
                            </span>
                          )}
                        </div>
                        {localTtsModel === "Edge-TTS" && edgeTtsStatus?.is_installed && (
                          <div className="w-2 h-2 rounded-full bg-purple-500" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                        {edgeTtsStatus?.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-400">大小: ~{edgeTtsStatus?.size_mb}MB</span>
                        {!edgeTtsStatus?.is_installed && (
                          <Button 
                            size="sm" 
                            className="h-7 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadTTSModel("Edge-TTS");
                            }}
                          >
                            <Download className="w-3 h-3 mr-1" />
                            下载
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    {/* ChatTTS - 实验性功能 */}
                    <div 
                      className={cn(
                        "p-3 rounded-lg border transition-all cursor-pointer",
                        localTtsModel === "ChatTTS" 
                          ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                          : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600",
                        !chatTtsStatus?.is_installed && "opacity-60"
                      )}
                      onClick={() => chatTtsStatus?.is_installed && setLocalTtsModel("ChatTTS")}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">ChatTTS</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                            实验性
                          </span>
                          {chatTtsStatus?.is_installed ? (
                            <span className="flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              已安装
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[11px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-full">
                              <AlertCircle className="w-3 h-3" />
                              未安装
                            </span>
                          )}
                        </div>
                        {localTtsModel === "ChatTTS" && chatTtsStatus?.is_installed && (
                          <div className="w-2 h-2 rounded-full bg-purple-500" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                        {chatTtsStatus?.description || "需要手动下载模型（约 1.5GB）"}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-400">大小: ~{chatTtsStatus?.size_mb || 1500}MB</span>
                        {!chatTtsStatus?.is_installed && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadTTSModel("ChatTTS");
                            }}
                          >
                            <Download className="w-3 h-3 mr-1" />
                            创建目录
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* API Key 安全提示 */}
            {ttsProvider !== "local" && (
              <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <div className="text-xs text-amber-700 dark:text-amber-300">
                    <p className="font-medium mb-1">安全提示</p>
                    <p>API Key 将存储在本地浏览器中。建议：</p>
                    <ul className="list-disc list-inside mt-1 space-y-0.5">
                      <li>不要在公共设备上保存 API Key</li>
                      <li>定期更换 API Key</li>
                      <li>使用后可清除浏览器数据</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* 背景音乐 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Music className="w-5 h-5 text-teal-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">背景音乐</h3>
            </div>
            <div className="space-y-2 mb-4">
              {bgMusicPresets.map((music) => (
                <button
                  key={music.id}
                  onClick={() => setSelectedMusic(music.id)}
                  className={cn(
                    "w-full p-2 rounded-lg text-left flex justify-between items-center transition-all",
                    selectedMusic === music.id
                      ? "bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800"
                      : "bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                  )}
                >
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{music.name}</span>
                  <span className="text-xs text-zinc-400">{music.duration}</span>
                </button>
              ))}
            </div>
            <Button className="w-full" variant="outline" size="sm" onClick={handleUploadCustomMusic}>
              上传自定义音乐
            </Button>
          </Card>

          {/* 音频参数 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-amber-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">音频参数</h3>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-zinc-600 dark:text-zinc-400">语音音量</span>
                  <span className="text-zinc-900 dark:text-zinc-100">{Math.round(voiceVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.01}
                  value={voiceVolume}
                  onChange={(e) => setVoiceVolume(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-zinc-600 dark:text-zinc-400">背景音乐音量</span>
                  <span className="text-zinc-900 dark:text-zinc-100">{Math.round(musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.01}
                  value={musicVolume}
                  onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-600 dark:text-zinc-400">智能闪避</span>
                <Switch
                  checked={enableDucking}
                  onCheckedChange={setEnableDucking}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-zinc-600 dark:text-zinc-400 block mb-1">淡入（秒）</label>
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    value={fadeIn}
                    onChange={(e) => setFadeIn(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-sm text-zinc-600 dark:text-zinc-400 block mb-1">淡出（秒）</label>
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    value={fadeOut}
                    onChange={(e) => setFadeOut(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* 右侧：视频合成与预览 */}
        <div className="lg:col-span-1 space-y-6">
          {/* 视频素材 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Video className="w-5 h-5 text-red-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">视频素材</h3>
            </div>
            <div className="border-2 border-dashed border-zinc-300 dark:border-zinc-600 rounded-lg p-8 text-center">
              <Video className="w-12 h-12 text-zinc-400 mx-auto mb-2" />
              {selectedVideo ? (
                <p className="text-zinc-700 dark:text-zinc-300 text-sm mb-2 font-medium">
                  {selectedVideo.split(/[\\/]/).pop()}
                </p>
              ) : (
                <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-2">点击下方按钮选择视频素材</p>
              )}
              <Button variant="outline" size="sm" onClick={handleSelectVideo}>
                选择视频
              </Button>
            </div>
          </Card>

          {/* 视频参数 */}
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-zinc-500" />
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">视频参数</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-zinc-600 dark:text-zinc-400 block mb-1">分辨率</label>
                <select className="w-full p-2 border border-zinc-200 dark:border-zinc-700 rounded bg-zinc-50 dark:bg-zinc-800" value={resolution} onChange={(e) => setResolution(e.target.value)}>
                  <option value="1080p">1080p (1920x1080)</option>
                  <option value="720p">720p (1280x720)</option>
                  <option value="4K">4K (3840x2160)</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-zinc-600 dark:text-zinc-400 block mb-1">码率</label>
                <select className="w-full p-2 border border-zinc-200 dark:border-zinc-700 rounded bg-zinc-50 dark:bg-zinc-800" value={bitrate} onChange={(e) => setBitrate(e.target.value)}>
                  <option value="8 Mbps">8 Mbps (推荐)</option>
                  <option value="12 Mbps">12 Mbps (高质量)</option>
                  <option value="5 Mbps">5 Mbps (标准)</option>
                </select>
              </div>
              <div>
                <label className="text-sm text-zinc-600 dark:text-zinc-400 block mb-1">输出格式</label>
                <select className="w-full p-2 border border-zinc-200 dark:border-zinc-700 rounded bg-zinc-50 dark:bg-zinc-800" value={outputFormat} onChange={(e) => setOutputFormat(e.target.value)}>
                  <option value="mp4">MP4 (H.264)</option>
                  <option value="webm">WebM (VP9)</option>
                  <option value="mov">MOV (ProRes)</option>
                </select>
              </div>
            </div>
          </Card>

          {/* 合成按钮 */}
          <Card className="p-4">
            <Button
              onClick={handleSynthesize}
              disabled={isProcessing}
              className="w-full h-12 text-base bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  {status}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Play className="w-4 h-4" />
                  开始合成
                </span>
              )}
            </Button>
            <div className="mt-4 text-xs text-zinc-400 text-center">
              <p>预计时间：{Math.ceil(scriptText.length / 10) + 10} 秒</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default VoiceVideoSynthesizer;
