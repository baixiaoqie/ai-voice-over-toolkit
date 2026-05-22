import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark" | "system";
type TTSProvider = "minimax" | "aliyun" | "baidu" | "local" | "mimo";
type LocalTTSModel = "Edge-TTS" | "ChatTTS";

export interface AgentDraft {
  task: string;
  transcript: string;
  referenceText: string;
  preferredSkillId?: string;
  useKnowledgeBase: boolean;
}

// TTS 模型状态
export interface TTSModelStatus {
    name: string;
    description: string;
    size_mb: number;
    is_installed: boolean;
}

// MIMO TTS 音色
export interface MimoVoice {
    id: string;
    name: string;
    description: string;
    language: string;
    gender: string;
}

interface AppState {
    // 当前激活的标签页
    activeTab: string;
    setActiveTab: (tab: string) => void;

    // 主题
    theme: Theme;
    setTheme: (theme: Theme) => void;

    // 设置
    settings: {
        defaultExportPath: string;
        resourceDownloadPath: string;
        ttsModelDownloadPath: string;
        gpuEnabled: boolean;
        aiProvider: string;
        lmStudioUrl: string;
        requestInterval: number;
        maxRetries: number;
        douyinParseApiUrl: string;
        videoDownloadApiUrl: string;
        localVideoApiUrl: string;
    };
    updateSettings: (settings: Partial<AppState["settings"]>) => void;

    // TTS 相关设置
    ttsProvider: TTSProvider;
    setTtsProvider: (provider: TTSProvider) => void;
    minimaxApiKey: string;
    setMinimaxApiKey: (key: string) => void;
    aliyunApiKey: string;
    setAliyunApiKey: (key: string) => void;
    baiduApiKey: string;
    setBaiduApiKey: (key: string) => void;
    mimoApiKey: string;
    setMimoApiKey: (key: string) => void;
    mimoApiUrl: string;
    setMimoApiUrl: (url: string) => void;
    mimoVoiceId: string;
    setMimoVoiceId: (voiceId: string) => void;
    localTtsModel: LocalTTSModel;
    setLocalTtsModel: (model: LocalTTSModel) => void;
    ttsSpeed: number;
    setTtsSpeed: (speed: number) => void;
    ttsPitch: number;
    setTtsPitch: (pitch: number) => void;
    ttsVolume: number;
    setTtsVolume: (volume: number) => void;

  // Agent 草稿
  agentDraft: AgentDraft | null;
  setAgentDraft: (draft: AgentDraft) => void;
  clearAgentDraft: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeTab: "video-script",
      setActiveTab: (tab) => set({ activeTab: tab }),

      theme: "light", // 强制默认为浅色模式，避免系统主题导致的混合丑陋 UI
      setTheme: (theme) => set({ theme }),

      settings: {
        defaultExportPath: "",
        resourceDownloadPath: "",
        ttsModelDownloadPath: "",
        gpuEnabled: true,
        aiProvider: "lmstudio",
        lmStudioUrl: "http://localhost:1234",
        requestInterval: 1000,
        maxRetries: 3,
        douyinParseApiUrl: "",
        videoDownloadApiUrl: "",
        localVideoApiUrl: "",
      },
      updateSettings: (newSettings) =>
        set((state) => ({
          settings: { ...state.settings, ...newSettings },
        })),

      // TTS 设置初始化
      ttsProvider: "minimax",
    setTtsProvider: (provider) => set({ ttsProvider: provider }),
    minimaxApiKey: "",
    setMinimaxApiKey: (key) => set({ minimaxApiKey: key }),
    aliyunApiKey: "",
    setAliyunApiKey: (key) => set({ aliyunApiKey: key }),
    baiduApiKey: "",
    setBaiduApiKey: (key) => set({ baiduApiKey: key }),
    mimoApiKey: "",
    setMimoApiKey: (key) => set({ mimoApiKey: key }),
    mimoApiUrl: "https://api.mimo.ai/v1/tts",
    setMimoApiUrl: (url) => set({ mimoApiUrl: url }),
    mimoVoiceId: "mimo-xiaoxin",
    setMimoVoiceId: (voiceId) => set({ mimoVoiceId: voiceId }),
    localTtsModel: "Edge-TTS",
    setLocalTtsModel: (model) => set({ localTtsModel: model }),
    ttsSpeed: 1.0,
    setTtsSpeed: (speed) => set({ ttsSpeed: speed }),
    ttsPitch: 1.0,
    setTtsPitch: (pitch) => set({ ttsPitch: pitch }),
    ttsVolume: 1.0,
    setTtsVolume: (volume) => set({ ttsVolume: volume }),

      agentDraft: null,
      setAgentDraft: (agentDraft) => set({ agentDraft }),
      clearAgentDraft: () => set({ agentDraft: null }),
    }),
    {
      name: "app-storage", // localStorage key
      partialize: (state) => ({
            theme: state.theme,
            settings: state.settings,
            ttsProvider: state.ttsProvider,
            minimaxApiKey: state.minimaxApiKey,
            aliyunApiKey: state.aliyunApiKey,
            baiduApiKey: state.baiduApiKey,
            mimoApiKey: state.mimoApiKey,
            mimoApiUrl: state.mimoApiUrl,
            mimoVoiceId: state.mimoVoiceId,
            localTtsModel: state.localTtsModel,
            ttsSpeed: state.ttsSpeed,
            ttsPitch: state.ttsPitch,
            ttsVolume: state.ttsVolume,
        }),
      // 处理迁移和验证
      merge: (persisted, current) => {
        try {
          if (!persisted) return current;
          
          // 安全合并设置，确保所有必需字段存在
          const persistedData = persisted as Partial<AppState>;
          
          return {
            ...current,
            theme: persistedData.theme || current.theme,
            settings: {
              // 保留当前的默认设置作为基础
              ...current.settings,
              // 只合并已存在的设置值
              ...(persistedData.settings || {}),
            },
            // TTS 设置
            ttsProvider: persistedData.ttsProvider || current.ttsProvider,
    minimaxApiKey: persistedData.minimaxApiKey || current.minimaxApiKey,
    aliyunApiKey: persistedData.aliyunApiKey || current.aliyunApiKey,
    baiduApiKey: persistedData.baiduApiKey || current.baiduApiKey,
    mimoApiKey: persistedData.mimoApiKey || current.mimoApiKey,
    mimoApiUrl: persistedData.mimoApiUrl || current.mimoApiUrl,
    mimoVoiceId: persistedData.mimoVoiceId || current.mimoVoiceId,
    localTtsModel: persistedData.localTtsModel || current.localTtsModel,
    ttsSpeed: persistedData.ttsSpeed || current.ttsSpeed,
    ttsPitch: persistedData.ttsPitch || current.ttsPitch,
    ttsVolume: persistedData.ttsVolume || current.ttsVolume,
          };
        } catch {
          // 出错时返回安全的默认值
          return current;
        }
      },
    }
  )
);
