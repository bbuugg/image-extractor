import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Image as ImageIcon, Search, Filter, X, RotateCcw, ChevronsDown, ChevronsUp, Settings, Radio, MousePointerClick } from "lucide-react";
import { COLOR_BUCKETS } from "@/types";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import { SettingsPanel } from "@/components/SettingsPanel";

interface FilterBarProps {
  onScrollHostToTop: () => void;
  onScrollHostToBottom: () => void;
  loading: boolean;
  totalExtracted: number;
  filteredCount: number;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  minWidth: string;
  setMinWidth: (val: string) => void;
  maxWidth: string;
  setMaxWidth: (val: string) => void;
  minHeight: string;
  setMinHeight: (val: string) => void;
  maxHeight: string;
  setMaxHeight: (val: string) => void;
  minSizeKb: string;
  setMinSizeKb: (val: string) => void;
  maxSizeKb: string;
  setMaxSizeKb: (val: string) => void;
  formatFilter: string;
  setFormatFilter: (val: string) => void;
  domainFilter: string;
  setDomainFilter: (val: string) => void;
  availableDomains: string[];
  orientationFilter: string;
  setOrientationFilter: (val: string) => void;
  colorFilter: string;
  setColorFilter: (val: string) => void;
  availableFormats: string[];
  realtimeMonitoring: boolean;
  setRealtimeMonitoring: (val: boolean) => void;
  onSelectElement: () => void;
  isSelectingElement: boolean;
  hasElementFilter: boolean;
  onClearElementFilter: () => void;
}

export function FilterBar(props: FilterBarProps) {
  const {
    onScrollHostToTop,
    onScrollHostToBottom,
    loading,
    totalExtracted,
    filteredCount,
    searchQuery,
    setSearchQuery,
    minWidth,
    setMinWidth,
    maxWidth,
    setMaxWidth,
    minHeight,
    setMinHeight,
    maxHeight,
    setMaxHeight,
    minSizeKb,
    setMinSizeKb,
    maxSizeKb,
    setMaxSizeKb,
    formatFilter,
    setFormatFilter,
    domainFilter,
    setDomainFilter,
    availableDomains,
    orientationFilter,
    setOrientationFilter,
    colorFilter,
    setColorFilter,
    availableFormats,
    realtimeMonitoring,
    setRealtimeMonitoring,
    onSelectElement,
    isSelectingElement,
    hasElementFilter,
    onClearElementFilter,
  } = props;

  const { t, translateColor } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const noImages = totalExtracted === 0;

  const hasActiveFilters =
    searchQuery !== "" ||
    minWidth !== "" ||
    maxWidth !== "" ||
    minHeight !== "" ||
    maxHeight !== "" ||
    minSizeKb !== "" ||
    maxSizeKb !== "" ||
    formatFilter !== "ALL" ||
    domainFilter !== "ALL" ||
    orientationFilter !== "ALL" ||
    colorFilter !== "ALL" ||
    hasElementFilter;

  const clearAllFilters = () => {
    setSearchQuery("");
    setMinWidth("");
    setMaxWidth("");
    setMinHeight("");
    setMaxHeight("");
    setMinSizeKb("");
    setMaxSizeKb("");
    setFormatFilter("ALL");
    setDomainFilter("ALL");
    setOrientationFilter("ALL");
    setColorFilter("ALL");
    onClearElementFilter();
  };

  return (
    <>
      <header className="flex items-center justify-between border-b bg-card px-4 py-3 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-2 text-primary font-semibold select-none">
          <ImageIcon className="w-5 h-5" />
          <span className="text-sm">{t("appName")}</span>
          <span className="text-xs text-muted-foreground font-normal">
            ({filteredCount}/{totalExtracted})
          </span>
          {realtimeMonitoring && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-medium text-green-600 dark:text-green-500 bg-green-500/10 border border-green-500/30 rounded-full px-1.5 py-0.5"
              title={t("monitoringActive")}
            >
              <Radio className="w-2.5 h-2.5 animate-pulse" />
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-1.5">
          {/* Select Element Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={hasElementFilter ? onClearElementFilter : onSelectElement}
            disabled={isSelectingElement}
            className={`h-8 w-8 relative cursor-pointer shadow-xs border border-transparent ${
              isSelectingElement
                ? "text-blue-500 bg-blue-500/10 animate-pulse"
                : hasElementFilter
                  ? "text-green-600 bg-green-500/10 hover:text-green-700 hover:bg-green-500/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
            title={hasElementFilter ? t("clearElementFilter") : t("selectElement")}
          >
            <MousePointerClick className="w-4 h-4" />
            {hasElementFilter && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full border border-background" />
            )}
          </Button>

          {/* Scroll Host page to top */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onScrollHostToTop}
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer shadow-xs border border-transparent"
            title={t("scrollHostToTop")}
          >
            <ChevronsUp className="w-4 h-4" />
          </Button>

          {/* Scroll Host page to bottom */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onScrollHostToBottom}
            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer shadow-xs border border-transparent"
            title={t("scrollHostToBottom")}
          >
            <ChevronsDown className="w-4 h-4" />
          </Button>

          {/* Filters Toggle Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(true)}
            className="h-8 w-8 relative text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer border border-transparent"
            title={t("filterOptions")}
          >
            <Filter className="w-4 h-4" />
            {hasActiveFilters && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border border-background animate-pulse" />
            )}
          </Button>

          {/* Settings Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSettingsOpen(true)}
            className="h-8 w-8 relative text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer border border-transparent"
            title={t("settings")}
          >
            <Settings className="w-4 h-4" />
            {realtimeMonitoring && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full border border-background animate-pulse" />
            )}
          </Button>
        </div>
      </header>

      {/* Drawer Overlay */}
      {isOpen && (
        <div 
          className="absolute inset-0 bg-black/40 backdrop-blur-xs z-50 transition-opacity duration-300 animate-in fade-in cursor-pointer"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Drawer Content */}
      <div 
        className={`absolute top-0 right-0 bottom-0 w-[280px] bg-background border-l border-border/80 shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-out select-none ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none invisible"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-semibold text-sm text-foreground">{t("filtersTitle")} ({filteredCount})</span>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setIsOpen(false)}
            className="h-8 w-8"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Drawer Scroll Container */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {/* Fuzzy Search URL */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("searchUrl")}</span>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                type="text" 
                placeholder={t("fuzzySearchPlaceholder")} 
                className="pl-8 h-9 text-sm bg-background"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={loading && noImages}
              />
            </div>
          </div>

          {/* Format (Type) */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("imageFormat")}</span>
            <Select value={formatFilter} onValueChange={(v) => setFormatFilter(v || "ALL")} disabled={loading && noImages}>
              <SelectTrigger className="h-9 text-xs bg-background truncate">
                <span className="truncate text-left font-medium">
                  {formatFilter === "ALL" ? t("allFormats") : formatFilter}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("allFormats")}</SelectItem>
                {availableFormats.map(fmt => (
                  <SelectItem key={fmt} value={fmt}>{fmt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Domain */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("domain")}</span>
            <Select value={domainFilter} onValueChange={(v) => setDomainFilter(v || "ALL")} disabled={loading && noImages}>
              <SelectTrigger className="h-9 text-xs bg-background truncate">
                <span className="truncate text-left font-medium">
                  {domainFilter === "ALL" ? t("allDomains") : domainFilter}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("allDomains")}</SelectItem>
                {availableDomains.map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Aspect Ratio */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("aspectRatio")}</span>
            <Select value={orientationFilter} onValueChange={(v) => setOrientationFilter(v || "ALL")} disabled={loading && noImages}>
              <SelectTrigger className="h-9 text-xs bg-background truncate">
                <span className="truncate text-left font-medium">
                  {orientationFilter === "ALL" ? t("allRatios") : orientationFilter === "PORTRAIT" ? t("portrait") : orientationFilter === "LANDSCAPE" ? t("landscape") : t("square")}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("allRatios")}</SelectItem>
                <SelectItem value="PORTRAIT">{t("portrait")}</SelectItem>
                <SelectItem value="LANDSCAPE">{t("landscape")}</SelectItem>
                <SelectItem value="SQUARE">{t("square")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Color Filter */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("dominantColor")}</span>
            <Select value={colorFilter} onValueChange={(v) => setColorFilter(v || "ALL")} disabled={loading && noImages}>
              <SelectTrigger className="h-9 text-xs bg-background truncate">
                <span className="truncate text-left font-medium">
                  {colorFilter === "ALL" ? t("allColors") : translateColor(colorFilter)}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">{t("allColors")}</SelectItem>
                {COLOR_BUCKETS.map(bucket => (
                  <SelectItem key={bucket.name} value={bucket.name}>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full border border-black/10 shadow-sm" style={{ backgroundColor: bucket.hex }} />
                      {translateColor(bucket.name)}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Dimensions */}
          <div className="flex flex-col gap-1.5 border-t pt-4 mt-2">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("resolutionRange")}</span>
            
            <div className="flex flex-col gap-3">
              {/* Width Inputs */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-muted-foreground font-medium">{t("width")}</span>
                <div className="flex items-center gap-1.5 bg-background rounded-md border border-input px-2 h-9">
                  <input
                    type="number"
                    placeholder={t("min")}
                    value={minWidth}
                    onChange={(e) => setMinWidth(e.target.value)}
                    disabled={loading && noImages}
                    className="w-full bg-transparent border-none text-xs focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="text-muted-foreground/50 text-[10px] select-none">-</span>
                  <input
                    type="number"
                    placeholder={t("max")}
                    value={maxWidth}
                    onChange={(e) => setMaxWidth(e.target.value)}
                    disabled={loading && noImages}
                    className="w-full bg-transparent border-none text-xs focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>

              {/* Height Inputs */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] text-muted-foreground font-medium">{t("height")}</span>
                <div className="flex items-center gap-1.5 bg-background rounded-md border border-input px-2 h-9">
                  <input
                    type="number"
                    placeholder={t("min")}
                    value={minHeight}
                    onChange={(e) => setMinHeight(e.target.value)}
                    disabled={loading && noImages}
                    className="w-full bg-transparent border-none text-xs focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="text-muted-foreground/50 text-[10px] select-none">-</span>
                  <input
                    type="number"
                    placeholder={t("max")}
                    value={maxHeight}
                    onChange={(e) => setMaxHeight(e.target.value)}
                    disabled={loading && noImages}
                    className="w-full bg-transparent border-none text-xs focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* File Size */}
          <div className="flex flex-col gap-1.5 border-t pt-4 mt-2">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{t("fileSizeRange")}</span>
            <div className="flex items-center gap-1.5 bg-background rounded-md border border-input px-2 h-9">
              <input
                type="number"
                min="0"
                step="1"
                placeholder={t("min")}
                value={minSizeKb}
                onChange={(e) => setMinSizeKb(e.target.value)}
                disabled={loading && noImages}
                className="w-full bg-transparent border-none text-xs focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-muted-foreground/50 text-[10px] select-none">-</span>
              <input
                type="number"
                min="0"
                step="1"
                placeholder={t("max")}
                value={maxSizeKb}
                onChange={(e) => setMaxSizeKb(e.target.value)}
                disabled={loading && noImages}
                className="w-full bg-transparent border-none text-xs focus:outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-muted-foreground/60 text-[10px] font-medium select-none shrink-0">KB</span>
            </div>
          </div>
        </div>

        {/* Reset Button */}
        {hasActiveFilters && (
          <div className="p-4 border-t bg-muted/20">
            <Button
              variant="outline"
              onClick={clearAllFilters}
              className="w-full flex items-center justify-center gap-2 h-9 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t("resetAllFilters")}
            </Button>
          </div>
        )}
      </div>

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        realtimeMonitoring={realtimeMonitoring}
        setRealtimeMonitoring={setRealtimeMonitoring}
      />
    </>
  );
}
