import { useState } from "react";
import { Copy, Check, ExternalLink, Download, ChevronDown, Loader2, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import type { ImageInfo } from "@/types";
import { useTranslation } from "@/i18n";

interface ImageCardProps {
  img: ImageInfo;
  isSelected: boolean;
  onToggleSelect: (url: string) => void;
  onDownload: (url: string) => void;
  onHighlight: (url: string) => void;
}

export function ImageCard({ img, isSelected, onToggleSelect, onDownload, onHighlight }: ImageCardProps) {
  const { t } = useTranslation();
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const formatSize = (bytes: number | null) => {
    if (bytes === null) return "Unknown";
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  const openInNewTab = (url: string) => {
    window.open(url, "_blank");
  };

  const searchImage = (engine: "google" | "tineye" | "yandex" | "baidu") => {
    let searchUrl = "";
    const encodedUrl = encodeURIComponent(img.url);
    switch (engine) {
      case "google":
        searchUrl = `https://lens.google.com/uploadbyurl?url=${encodedUrl}`;
        break;
      case "tineye":
        searchUrl = `https://tineye.com/search?url=${encodedUrl}`;
        break;
      case "yandex":
        searchUrl = `https://yandex.com/images/search?rpt=imageview&url=${encodedUrl}`;
        break;
      case "baidu":
        searchUrl = `https://graph.baidu.com/pcpage/index?tpl_from=pc#search_url=${encodedUrl}`;
        break;
    }
    if (searchUrl) {
      window.open(searchUrl, "_blank");
    }
  };

  const downloadConverted = async (mimeType: string, ext: string) => {
    try {
      setConverting(true);
      const res = await fetch(img.url);
      const blob = await res.blob();
      const bmp = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No canvas context");
      
      // 对 JPG 进行白色背景填充（防止透明部分变黑）
      if (mimeType === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      
      ctx.drawImage(bmp, 0, 0);
      
      canvas.toBlob((convertedBlob) => {
        if (!convertedBlob) {
          setConverting(false);
          return;
        }
        
        const objectUrl = URL.createObjectURL(convertedBlob);
        
        if (chrome && chrome.downloads) {
          chrome.downloads.download({
            url: objectUrl,
            filename: `image_${Date.now()}.${ext}`,
            saveAs: false
          }, () => {
             URL.revokeObjectURL(objectUrl);
             setConverting(false);
          });
        } else {
          const a = document.createElement('a');
          a.href = objectUrl;
          a.download = `image_${Date.now()}.${ext}`;
          a.click();
          URL.revokeObjectURL(objectUrl);
          setConverting(false);
        }
      }, mimeType, 0.85);
      
    } catch (e) {
      console.error("Format conversion failed", e);
      setConverting(false);
    }
  };

  const hasDimensions = img.width > 0 && img.height > 0;
  const ratio = hasDimensions ? `${img.width} / ${img.height}` : "4/3";

  return (
    <div 
      className={`relative flex flex-col w-full break-inside-avoid mb-4 rounded-md overflow-hidden group bg-muted border-2 transition-colors duration-200 image-card-container ${isSelected ? 'border-primary' : 'border-border'}`}
    >
      {/* Top Left Checkbox - always visible, z-30 to overlay hover layer */}
      <div 
        className="absolute top-2 left-2 z-30 bg-black/40 rounded-md p-1 backdrop-blur-sm cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect(img.url);
        }}
      >
        <Checkbox 
          checked={isSelected}
          onCheckedChange={() => onToggleSelect(img.url)}
        />
      </div>

      {/* Image Container - centering the image inside aspect ratio */}
      <div 
        className="relative w-full overflow-hidden flex items-center justify-center"
        style={{ aspectRatio: ratio }}
      >
        {/* Skeleton / Shimmer */}
        {!isLoaded && (
          <div className="absolute inset-0 bg-muted-foreground/5 animate-pulse flex items-center justify-center">
            <span className="text-[10px] text-muted-foreground/45 select-none font-medium">{t("loading")}</span>
          </div>
        )}

        <img
          src={img.url}
          alt="Extracted"
          className={`w-full h-auto max-h-full object-contain block transition-all duration-300 ${
            isLoaded 
              ? 'opacity-100 scale-100' 
              : 'opacity-0 scale-95 absolute inset-0'
          }`}
          loading="lazy"
          onLoad={() => setIsLoaded(true)}
        />
      </div>

      {/* Info bar: dimensions + URL on one line */}
      <div
        className={`w-full flex items-center gap-1.5 text-[10px] px-2 py-1.5 bg-card border-t border-t-border/50 font-mono cursor-text transition-colors duration-200 ${isSelected ? 'text-primary/95 bg-primary/5 border-t-primary/20' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {hasDimensions && (
          <span className="shrink-0 text-muted-foreground/50 select-none">{img.width}×{img.height}</span>
        )}
        <span className="truncate text-muted-foreground/80 select-all" title={img.url}>{img.url}</span>
      </div>

      {/* Overlay - covers the entire parent container (both image and URL bar) */}
      <div 
        className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3 text-white cursor-pointer card-overlay-pad card-overlay-content z-20"
        onClick={() => onHighlight(img.url)}
        title={t("clickToLocate")}
      >
        
        {/* Top Metadata */}
        <div className="flex flex-wrap gap-2 items-start justify-end w-full card-metadata-wrap">
          <span className="inline-flex items-center rounded-md border border-white/20 px-2 py-0.5 text-xs font-semibold bg-black/40 card-metadata-badge card-format-badge">
            {img.format}
          </span>
          <span className="inline-flex items-center rounded-md border border-white/20 px-2 py-0.5 text-xs font-medium bg-black/40 card-metadata-badge card-resolution-badge">
            {img.width} × {img.height}
          </span>
          <span className="inline-flex items-center rounded-md border border-white/20 px-2 py-0.5 text-xs font-medium bg-black/40 whitespace-nowrap card-metadata-badge card-size-badge">
            {formatSize(img.size)}
          </span>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col gap-2">
          {/* Action Buttons */}
          <div 
            className="flex items-center justify-end gap-1.5 card-action-container"
            onClick={(e) => e.stopPropagation()}
          >
            <Button 
              size="icon" 
              variant="secondary" 
              className="h-8 w-8 shrink-0 bg-white/20 hover:bg-white/40 text-white border-none card-action-btn card-action-btn-copy" 
              onClick={() => copyToClipboard(img.url)}
              title={t("copyUrl")}
            >
              {copiedUrl === img.url ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </Button>
            <Button 
              size="icon" 
              variant="secondary" 
              className="h-8 w-8 shrink-0 bg-white/20 hover:bg-white/40 text-white border-none card-action-btn card-action-btn-open"
              onClick={() => openInNewTab(img.url)}
              title={t("openInNewTab")}
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
            
            {/* Reverse Image Search Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <div 
                  className="h-8 w-8 shrink-0 bg-white/20 hover:bg-white/40 text-white border-none rounded-md flex items-center justify-center card-action-btn cursor-pointer"
                  title={t("reverseSearch")}
                >
                  <Compass className="w-4 h-4" />
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36 bg-popover/95 backdrop-blur-md">
                <DropdownMenuItem onClick={() => searchImage("google")} className="cursor-pointer">
                  Google
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => searchImage("tineye")} className="cursor-pointer">
                  TinEye
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => searchImage("yandex")} className="cursor-pointer">
                  Yandex
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => searchImage("baidu")} className="cursor-pointer">
                  Baidu
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Download with Dropdown */}
            <div className="flex items-center rounded-md overflow-hidden bg-white/20 hover:bg-white/30 transition-colors">
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 shrink-0 bg-transparent hover:bg-white/20 text-white border-none rounded-none card-action-btn"
                onClick={() => onDownload(img.url)}
                title={t("downloadOriginal")}
                disabled={converting}
              >
                {converting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <div
                    className="h-8 w-6 shrink-0 bg-transparent hover:bg-white/20 text-white border-none rounded-none border-l border-white/20 flex items-center justify-center cursor-pointer card-split-trigger"
                    title={t("convertAndDownload")}
                  >
                    <ChevronDown className="w-3 h-3" />
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-32 bg-popover/95 backdrop-blur-md">
                  <DropdownMenuItem onClick={() => downloadConverted("image/png", "png")}>
                    {t("saveAs")} PNG
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => downloadConverted("image/jpeg", "jpg")}>
                    {t("saveAs")} JPG
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => downloadConverted("image/webp", "webp")}>
                    {t("saveAs")} WEBP
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
