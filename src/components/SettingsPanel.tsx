import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { useTranslation, type Language } from "@/i18n";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  realtimeMonitoring: boolean;
  setRealtimeMonitoring: (val: boolean) => void;
}

export function SettingsPanel({
  isOpen,
  onClose,
  realtimeMonitoring,
  setRealtimeMonitoring,
}: SettingsPanelProps) {
  const { t, language, setLanguage } = useTranslation();

  return (
    <>
      {isOpen && (
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-xs z-50 transition-opacity duration-300 animate-in fade-in cursor-pointer"
          onClick={onClose}
        />
      )}

      <div
        className={`absolute top-0 right-0 bottom-0 w-[280px] bg-background border-l border-border/80 shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-out select-none ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none invisible"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-semibold text-sm text-foreground">
            {t("settingsTitle")}
          </span>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-card p-3">
            <span className="text-sm font-medium text-foreground leading-none">
              {t("language")}
            </span>
            <Select
              value={language}
              onValueChange={(v) => v && setLanguage(v as Language)}
            >
              <SelectTrigger className="h-8 w-[120px] text-xs bg-background">
                <span className="truncate text-left font-medium">
                  {language === "zh" ? "简体中文" : "English"}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="zh">简体中文</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <label
            htmlFor="realtime-monitoring-switch"
            className="flex items-start justify-between gap-3 rounded-md border border-border/60 bg-card p-3 cursor-pointer hover:border-border transition-colors"
          >
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-sm font-medium text-foreground leading-none">
                {t("realtimeMonitoring")}
              </span>
              <span className="text-[11px] text-muted-foreground leading-relaxed">
                {t("realtimeMonitoringDesc")}
              </span>
            </div>
            <Switch
              id="realtime-monitoring-switch"
              checked={realtimeMonitoring}
              onCheckedChange={(checked) => setRealtimeMonitoring(checked)}
              className="mt-0.5 shrink-0"
            />
          </label>
        </div>
      </div>
    </>
  );
}
