import { useState, Suspense, lazy } from "react";
import { Video, Link, Download } from "lucide-react";
import { cn } from "@/lib/utils";

const LocalVideo = lazy(() => import("@/pages/LocalVideo").then(m => ({ default: m.LocalVideo })));
const DouyinLink = lazy(() => import("@/pages/DouyinLink").then(m => ({ default: m.DouyinLink })));
const VideoDownload = lazy(() => import("@/pages/VideoDownload").then(m => ({ default: m.VideoDownload })));

type SubTab = "local-video" | "douyin-link" | "video-download";

interface SubTabItem {
  id: SubTab;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const subTabs: SubTabItem[] = [
  {
    id: "local-video",
    label: "本地视频导入",
    icon: <Video className="w-4 h-4" />,
    description: "导入本地视频文件，批量提取文案",
  },
  {
    id: "douyin-link",
    label: "抖音链接解析",
    icon: <Link className="w-4 h-4" />,
    description: "解析抖音分享链接，提取视频文案",
  },
  {
    id: "video-download",
    label: "视频下载",
    icon: <Download className="w-4 h-4" />,
    description: "批量下载抖音无水印视频",
  },
];

function SubTabLoader() {
  return (
    <div className="flex items-center justify-center h-64 gap-2 text-zinc-500">
      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500" />
      <span className="text-sm">加载中...</span>
    </div>
  );
}

export function VideoScriptParser() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("local-video");

  const renderContent = () => {
    switch (activeSubTab) {
      case "local-video":
        return <LocalVideo />;
      case "douyin-link":
        return <DouyinLink />;
      case "video-download":
        return <VideoDownload />;
      default:
        return <LocalVideo />;
    }
  };

  return (
    <div className="space-y-6 animate-enter">
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-lg rounded-2xl border border-zinc-200/60 dark:border-zinc-800/60 p-1.5 shadow-sm">
        <div className="flex items-center gap-1.5">
          {subTabs.map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={cn(
                  "relative flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-[13px] font-medium transition-all duration-300",
                  isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100/50 dark:hover:bg-white/5"
                )}
              >
                {isActive && (
                  <div className="absolute inset-0 bg-blue-50 dark:bg-blue-500/10 border border-blue-200/60 dark:border-blue-500/20 rounded-xl shadow-sm" />
                )}
                <span
                  className={cn(
                    "relative z-10 transition-transform duration-300",
                    isActive ? "scale-110" : ""
                  )}
                >
                  {tab.icon}
                </span>
                <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                <span className="relative z-10 sm:hidden text-xs">{tab.label.slice(0, 4)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative">
        <Suspense fallback={<SubTabLoader />}>
          {renderContent()}
        </Suspense>
      </div>
    </div>
  );
}

export default VideoScriptParser;
