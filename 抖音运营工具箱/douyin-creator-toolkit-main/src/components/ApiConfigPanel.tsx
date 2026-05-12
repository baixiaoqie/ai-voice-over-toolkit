import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Settings, Check, AlertCircle, Save } from "lucide-react";
import { useToast } from "@/hooks/useToast";

interface ApiConfigPanelProps {
  label: string;
  description: string;
  currentValue: string;
  onSave: (url: string) => void;
}

export function ApiConfigPanel({
  label,
  description,
  currentValue,
  onSave,
}: ApiConfigPanelProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempUrl, setTempUrl] = useState(currentValue);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const validateUrl = (url: string): boolean => {
    if (!url) return true; // 允许空值（使用默认）
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleSave = async () => {
    if (!validateUrl(tempUrl)) {
      toast({
        title: "URL 格式错误",
        description: "请输入有效的 URL",
        variant: "error",
      });
      return;
    }

    setIsSaving(true);
    try {
      onSave(tempUrl);
      setIsEditing(false);
      toast({
        title: "保存成功",
        description: `${label}已更新`,
      });
    } catch (e) {
      toast({
        title: "保存失败",
        description: String(e),
        variant: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900/50 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
            <Settings className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <p className="font-medium text-zinc-800 dark:text-zinc-100">{label}</p>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-1">
              {description}
            </p>
          </div>
        </div>

        {!isEditing && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-lg"
            onClick={() => setIsEditing(true)}
          >
            配置
          </Button>
        )}
      </div>

      {isEditing ? (
        <div className="mt-4 space-y-3">
          <Input
            placeholder="请输入接口地址，例如: https://api.example.com"
            value={tempUrl}
            onChange={(e) => setTempUrl(e.target.value)}
            className="w-full"
          />
          <div className="flex items-center justify-between">
            {!validateUrl(tempUrl) && tempUrl && (
              <div className="flex items-center gap-1 text-[12px] text-amber-600">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>URL 格式无效</span>
              </div>
            )}
            <div className="flex gap-2 ml-auto">
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg"
                onClick={() => {
                  setTempUrl(currentValue);
                  setIsEditing(false);
                }}
                disabled={isSaving}
              >
                取消
              </Button>
              <Button
                size="sm"
                className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleSave}
                disabled={isSaving || !validateUrl(tempUrl)}
              >
                {isSaving ? (
                  <>
                    <Save className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    保存中
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 mr-1.5" />
                    保存
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      ) : currentValue ? (
        <div className="mt-3">
          <p className="text-[13px] text-zinc-600 dark:text-zinc-400 font-mono break-all">
            {currentValue}
          </p>
        </div>
      ) : (
        <div className="mt-3">
          <p className="text-[13px] text-zinc-400 dark:text-zinc-500 italic">
            使用默认配置
          </p>
        </div>
      )}
    </div>
  );
}
