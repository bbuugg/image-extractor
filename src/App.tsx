import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Download, Image as ImageIcon, Loader2, Copy, Check, ExternalLink } from "lucide-react";

type ImageInfo = {
  url: string;
  width: number;
  height: number;
  format: string;
  size: number | null;
};

export default function App() {
  const [images, setImages] = useState<ImageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!chrome || !chrome.tabs) {
      setLoading(false);
      return;
    }

    const extractImages = () => {
      const imgElements = document.querySelectorAll("img");
      const map = new Map<string, { url: string; width: number; height: number }>();
      imgElements.forEach((img) => {
        if (img.src && img.src.startsWith("http")) {
          // 只保留第一次出现的记录，去重
          if (!map.has(img.src)) {
            map.set(img.src, {
              url: img.src,
              width: img.naturalWidth || 0,
              height: img.naturalHeight || 0,
            });
          }
        }
      });
      return Array.from(map.values());
    };

    const fetchMetadata = async (imgs: { url: string; width: number; height: number }[]) => {
      const enriched: ImageInfo[] = [];
      for (const img of imgs) {
        let size: number | null = null;
        let format = "Unknown";
        try {
          // Attempt to get headers
          const res = await fetch(img.url, { method: "HEAD" });
          if (res.ok) {
            const contentLength = res.headers.get("content-length");
            if (contentLength) size = parseInt(contentLength, 10);
            
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.startsWith("image/")) {
              format = contentType.replace("image/", "").toUpperCase();
            } else {
              // fallback to extension
              const extMatch = img.url.match(/\.([a-zA-Z0-9]+)(?:[\?#]|$)/);
              if (extMatch) format = extMatch[1].toUpperCase();
            }
          }
        } catch (e) {
          // Fallback format by extension if fetch fails (e.g. CORS)
          const extMatch = img.url.match(/\.([a-zA-Z0-9]+)(?:[\?#]|$)/);
          if (extMatch) format = extMatch[1].toUpperCase();
        }
        
        enriched.push({
          ...img,
          format,
          size,
        });
      }
      setImages(enriched);
      setLoading(false);
    };

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.id) {
        chrome.scripting.executeScript(
          {
            target: { tabId: activeTab.id },
            func: extractImages,
          },
          (results) => {
            if (results && results[0] && results[0].result) {
              // 异步获取额外信息
              fetchMetadata(results[0].result);
            } else {
              setLoading(false);
            }
          }
        );
      } else {
        setLoading(false);
      }
    });
  }, []);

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

  const downloadImage = (url: string) => {
    if (chrome && chrome.downloads) {
      chrome.downloads.download({ url });
    }
  };

  const downloadAll = () => {
    images.forEach(img => downloadImage(img.url));
  };

  return (
    <div className="w-full h-screen bg-background flex flex-col font-sans">
      <header className="flex items-center justify-between px-4 py-3 border-b bg-card sticky top-0 z-10">
        <div className="flex items-center gap-2 text-primary font-semibold">
          <ImageIcon className="w-5 h-5" />
          <span>Image Extractor</span>
        </div>
        <Button size="sm" onClick={downloadAll} disabled={images.length === 0 || loading}>
          <Download className="w-4 h-4 mr-1" />
          Download All ({images.length})
        </Button>
      </header>

      <main className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-sm font-medium">Scanning and fetching metadata...</span>
          </div>
        ) : images.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
            <ImageIcon className="w-12 h-12 opacity-20" />
            <span className="text-sm">No images found on this page.</span>
          </div>
        ) : (
          <ScrollArea className="h-full w-full p-4">
            <div className="flex flex-col gap-4 pb-4">
              {images.map((img, index) => (
                <Card key={index} className="overflow-hidden flex flex-row p-3 gap-4 hover:border-primary/50 transition-colors">
                  {/* Thumbnail */}
                  <div className="w-24 h-24 shrink-0 rounded-md overflow-hidden bg-muted flex items-center justify-center relative group">
                    <img
                      src={img.url}
                      alt={`Extracted ${index}`}
                      className="object-cover w-full h-full"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button
                        size="icon"
                        variant="secondary"
                        className="rounded-full w-8 h-8 opacity-90 hover:opacity-100"
                        onClick={() => downloadImage(img.url)}
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex flex-col justify-between flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex gap-2 flex-wrap">
                        <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold text-primary bg-primary/10 border-primary/20">
                          {img.format}
                        </span>
                        <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {img.width} × {img.height}
                        </span>
                        <span className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {formatSize(img.size)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 truncate text-xs text-muted-foreground bg-muted p-1.5 rounded-md border select-all" title={img.url}>
                        {img.url}
                      </div>
                      <Button 
                        size="icon" 
                        variant="outline" 
                        className="h-7 w-7 shrink-0" 
                        onClick={() => copyToClipboard(img.url)}
                        title="Copy URL"
                      >
                        {copiedUrl === img.url ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </Button>
                      <Button 
                        size="icon" 
                        variant="outline" 
                        className="h-7 w-7 shrink-0"
                        onClick={() => openInNewTab(img.url)}
                        title="Open in new tab"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </main>
    </div>
  );
}
