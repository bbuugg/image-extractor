import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import {
  Loader2,
  Filter,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  Download,
  Copy,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import JSZip from "jszip";
import type { ImageInfo } from "@/types";
import { COLOR_BUCKETS } from "@/types";
import { FilterBar } from "@/components/FilterBar";
import { ImageCard } from "@/components/ImageCard";
import { useTranslation } from "./i18n";

export default function App() {
  const { t } = useTranslation();
  const [images, setImages] = useState<ImageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
  const [zipping, setZipping] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  // Checkbox ref for the bottom select-all checkbox
  const bottomCheckboxRef = useRef<HTMLInputElement>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [minWidth, setMinWidth] = useState("");
  const [maxWidth, setMaxWidth] = useState("");
  const [minHeight, setMinHeight] = useState("");
  const [maxHeight, setMaxHeight] = useState("");
  const [orientationFilter, setOrientationFilter] = useState("ALL");
  const [formatFilter, setFormatFilter] = useState("ALL");
  const [colorFilter, setColorFilter] = useState("ALL");

  // Scroll arrows state
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const performExtraction = () => {
    setLoading(true);
    setImages([]);
    setSelectedUrls(new Set());

    if (!chrome || !chrome.tabs) {
      setLoading(false);
      return;
    }

    const extractImages = () => {
      const imgElements = document.querySelectorAll("img");
      const map = new Map<
        string,
        { url: string; width: number; height: number }
      >();
      imgElements.forEach((img) => {
        if (img.src && img.src.startsWith("http")) {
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

    const processImage = async (img: {
      url: string;
      width: number;
      height: number;
    }): Promise<ImageInfo> => {
      let size: number | null = null;
      let format = "Unknown";
      let colorName: string | null = null;
      let colorHex: string | null = null;

      try {
        const res = await fetch(img.url);
        if (res.ok) {
          const contentType = res.headers.get("content-type");
          if (contentType && contentType.startsWith("image/")) {
            format = contentType.replace("image/", "").toUpperCase();
          } else {
            const extMatch = img.url.match(/\.([a-zA-Z0-9]+)(?:[\?#]|$)/);
            if (extMatch) format = extMatch[1].toUpperCase();
          }

          try {
            const blob = await res.blob();
            size = blob.size;

            const bmp = await createImageBitmap(blob);
            const canvas = document.createElement("canvas");
            canvas.width = 50;
            canvas.height = 50;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(bmp, 0, 0, 50, 50);
              const data = ctx.getImageData(0, 0, 50, 50).data;
              let r = 0,
                g = 0,
                b = 0,
                count = 0;
              for (let i = 0; i < data.length; i += 4) {
                if (data[i + 3] > 10) {
                  r += data[i];
                  g += data[i + 1];
                  b += data[i + 2];
                  count++;
                }
              }
              if (count > 0) {
                r = Math.round(r / count);
                g = Math.round(g / count);
                b = Math.round(b / count);

                let closest = COLOR_BUCKETS[0];
                let minDistance = Infinity;
                for (const bucket of COLOR_BUCKETS) {
                  const d = Math.sqrt(
                    Math.pow(r - bucket.r, 2) +
                      Math.pow(g - bucket.g, 2) +
                      Math.pow(b - bucket.b, 2),
                  );
                  if (d < minDistance) {
                    minDistance = d;
                    closest = bucket;
                  }
                }
                colorName = closest.name;
                colorHex = closest.hex;
              }
            }
          } catch (e) {
            console.error("Color extraction failed for", img.url, e);
          }
        }
      } catch (e) {
        const extMatch = img.url.match(/\.([a-zA-Z0-9]+)(?:[\?#]|$)/);
        if (extMatch) format = extMatch[1].toUpperCase();
      }

      return { ...img, format, size, colorName, colorHex };
    };

    const fetchMetadataInBatches = async (
      imgs: { url: string; width: number; height: number }[],
    ) => {
      const BATCH_SIZE = 5;
      const initialSelected = new Set<string>();
      imgs.forEach((img) => initialSelected.add(img.url));
      setSelectedUrls(initialSelected);

      for (let i = 0; i < imgs.length; i += BATCH_SIZE) {
        const batch = imgs.slice(i, i + BATCH_SIZE);
        const results = await Promise.all(batch.map(processImage));
        setImages((prev) => [...prev, ...results]);
      }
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
              fetchMetadataInBatches(results[0].result);
            } else {
              setLoading(false);
            }
          },
        );
      } else {
        setLoading(false);
      }
    });
  };

  useEffect(() => {
    performExtraction();
  }, []);

  const downloadImage = (url: string) => {
    if (chrome && chrome.downloads) {
      chrome.downloads.download({ url });
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = "";
      a.click();
    }
  };

  const highlightImage = (url: string) => {
    if (!chrome || !chrome.tabs) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.id) {
        chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: (src) => {
            const imgs = document.querySelectorAll("img");
            for (const img of imgs) {
              if (img.src === src) {
                img.scrollIntoView({ behavior: "smooth", block: "center" });

                // Blocker overlay: blocks all interaction
                const blocker = document.createElement("div");
                blocker.style.position = "fixed";
                blocker.style.inset = "0";
                blocker.style.zIndex = "2147483646";
                blocker.style.pointerEvents = "all";
                blocker.style.cursor = "not-allowed";
                document.body.appendChild(blocker);

                // Selection frame overlay on the image
                const overlay = document.createElement("div");
                overlay.style.position = "fixed";
                overlay.style.backgroundColor = "rgba(59, 130, 246, 0.15)";
                overlay.style.border = "3px solid #3b82f6";
                overlay.style.boxShadow = "0 0 0 9999px rgba(0, 0, 0, 0.65)";
                overlay.style.zIndex = "2147483647";
                overlay.style.pointerEvents = "none";
                overlay.style.transition = "opacity 0.3s ease";
                overlay.style.opacity = "0";

                document.body.appendChild(overlay);

                const updatePosition = () => {
                  const rect = img.getBoundingClientRect();
                  overlay.style.top = rect.top + "px";
                  overlay.style.left = rect.left + "px";
                  overlay.style.width = rect.width + "px";
                  overlay.style.height = rect.height + "px";
                };

                updatePosition();
                overlay.getBoundingClientRect();
                overlay.style.opacity = "1";

                const intervalId = setInterval(updatePosition, 16);

                setTimeout(() => {
                  overlay.style.opacity = "0";
                  blocker.remove();
                  setTimeout(() => {
                    clearInterval(intervalId);
                    overlay.remove();
                  }, 300);
                }, 2500);
                break;
              }
            }
          },
          args: [url],
        });
      }
    });
  };

  const scrollHostToTop = () => {
    if (!chrome || !chrome.tabs) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.id) {
        chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: () => {
            window.scrollTo({
              top: 0,
              behavior: "smooth",
            });
          },
        });
      }
    });
  };

  const scrollHostToBottom = () => {
    if (!chrome || !chrome.tabs) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.id) {
        chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: () => {
            window.scrollTo({
              top: Math.max(
                document.body.scrollHeight,
                document.documentElement.scrollHeight,
              ),
              behavior: "smooth",
            });
          },
        });
      }
    });
  };

  const lastFormatsRef = useRef<string[]>([]);
  const availableFormats = useMemo(() => {
    const formats = new Set(
      images.map((img) => img.format).filter((f) => f !== "Unknown"),
    );
    const list = Array.from(formats).sort();
    if (list.length > 0) {
      lastFormatsRef.current = list;
      return list;
    }
    if (loading && lastFormatsRef.current.length > 0) {
      return lastFormatsRef.current;
    }
    return [];
  }, [images, loading]);

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      if (
        searchQuery &&
        !img.url.toLowerCase().includes(searchQuery.toLowerCase())
      )
        return false;
      if (formatFilter !== "ALL" && img.format !== formatFilter) return false;
      if (orientationFilter !== "ALL") {
        if (orientationFilter === "PORTRAIT" && img.width >= img.height)
          return false;
        if (orientationFilter === "LANDSCAPE" && img.height >= img.width)
          return false;
        if (orientationFilter === "SQUARE" && img.width !== img.height)
          return false;
      }
      if (minWidth) {
        const minW = parseInt(minWidth, 10);
        if (!isNaN(minW) && img.width < minW) return false;
      }
      if (maxWidth) {
        const maxW = parseInt(maxWidth, 10);
        if (!isNaN(maxW) && img.width > maxW) return false;
      }
      if (minHeight) {
        const minH = parseInt(minHeight, 10);
        if (!isNaN(minH) && img.height < minH) return false;
      }
      if (maxHeight) {
        const maxH = parseInt(maxHeight, 10);
        if (!isNaN(maxH) && img.height > maxH) return false;
      }
      if (colorFilter !== "ALL" && img.colorName !== colorFilter) return false;
      return true;
    });
  }, [
    images,
    searchQuery,
    formatFilter,
    orientationFilter,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    colorFilter,
  ]);

  const filteredUrls = useMemo(
    () => filteredImages.map((img) => img.url),
    [filteredImages],
  );
  const selectedFilteredCount = filteredUrls.filter((url) =>
    selectedUrls.has(url),
  ).length;
  const isAllSelected =
    selectedFilteredCount === filteredUrls.length && filteredUrls.length > 0;
  const isIndeterminate =
    selectedFilteredCount > 0 && selectedFilteredCount < filteredUrls.length;

  useEffect(() => {
    if (bottomCheckboxRef.current) {
      bottomCheckboxRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  const handleToggleAll = () => {
    const next = new Set(selectedUrls);
    if (isAllSelected) {
      filteredUrls.forEach((url) => next.delete(url));
    } else {
      filteredUrls.forEach((url) => next.add(url));
    }
    setSelectedUrls(next);
  };

  const handleToggleSelect = (url: string) => {
    const next = new Set(selectedUrls);
    if (next.has(url)) next.delete(url);
    else next.add(url);
    setSelectedUrls(next);
  };

  const copyAllUrls = async () => {
    const targets = filteredImages.filter((img) => selectedUrls.has(img.url));
    const urlsText = targets.map((img) => img.url).join("\n");
    if (!urlsText) return;
    try {
      await navigator.clipboard.writeText(urlsText);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch (err) {
      console.error("Failed to copy all URLs", err);
    }
  };

  const downloadAllAsZip = async (
    targetMimeType?: string,
    extension?: string,
  ) => {
    if (zipping) return;
    setZipping(true);

    try {
      const zip = new JSZip();
      const targets = filteredImages.filter((img) => selectedUrls.has(img.url));

      const promises = targets.map(async (img, index) => {
        try {
          const res = await fetch(img.url);
          if (!res.ok) throw new Error("Fetch failed");
          const blob = await res.blob();

          let fileBlob = blob;
          let ext = extension;

          if (!ext) {
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.startsWith("image/")) {
              ext = contentType.replace("image/", "").toLowerCase();
            } else {
              const extMatch = img.url.match(/\.([a-zA-Z0-9]+)(?:[\?#]|$)/);
              ext = extMatch ? extMatch[1].toLowerCase() : "png";
            }
            if (ext === "jpeg") ext = "jpg";
          }

          if (targetMimeType && targetMimeType !== "original") {
            const bmp = await createImageBitmap(blob);
            const canvas = document.createElement("canvas");
            canvas.width = bmp.width;
            canvas.height = bmp.height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              if (targetMimeType === "image/jpeg") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
              }
              ctx.drawImage(bmp, 0, 0);
              const converted = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob((b) => resolve(b), targetMimeType, 0.85);
              });
              if (converted) {
                fileBlob = converted;
              }
            }
          }

          const filename = `image_${index + 1}.${ext}`;
          zip.file(filename, fileBlob);
        } catch (e) {
          console.error("Failed to add image to zip:", img.url, e);
        }
      });

      await Promise.all(promises);

      const content = await zip.generateAsync({ type: "blob" });
      const zipUrl = URL.createObjectURL(content);

      const a = document.createElement("a");
      a.href = zipUrl;
      a.download = "extracted_images.zip";
      a.click();
      URL.revokeObjectURL(zipUrl);
    } catch (e) {
      console.error("ZIP creation failed", e);
    } finally {
      setZipping(false);
    }
  };

  const scrollTo = (direction: "up" | "down") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: direction === "up" ? 0 : el.scrollHeight,
      behavior: "smooth",
    });
  };

  return (
    <div className="w-full h-screen bg-background flex flex-col font-sans relative overflow-hidden">
      <FilterBar
        onScrollHostToTop={scrollHostToTop}
        onScrollHostToBottom={scrollHostToBottom}
        loading={loading}
        totalExtracted={images.length}
        filteredCount={filteredImages.length}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        minWidth={minWidth}
        setMinWidth={setMinWidth}
        maxWidth={maxWidth}
        setMaxWidth={setMaxWidth}
        minHeight={minHeight}
        setMinHeight={setMinHeight}
        maxHeight={maxHeight}
        setMaxHeight={setMaxHeight}
        formatFilter={formatFilter}
        setFormatFilter={setFormatFilter}
        orientationFilter={orientationFilter}
        setOrientationFilter={setOrientationFilter}
        colorFilter={colorFilter}
        setColorFilter={setColorFilter}
        availableFormats={availableFormats}
      />

      <main className="flex-1 overflow-hidden relative">
        {loading && images.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-sm font-medium">{t("scanning")}</span>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2 p-6 text-center">
            <Filter className="w-10 h-10 opacity-20" />
            <span className="text-sm font-medium">
              {images.length === 0 ? t("noImages") : t("noMatches")}
            </span>
            {images.length === 0 && (
              <span className="text-xs text-muted-foreground/80 mt-1 max-w-[220px]">
                {t("tryScrolling")}
              </span>
            )}
          </div>
        ) : (
          <>
            {/* Scroll Up Arrow */}
            <button
              onClick={() => scrollTo("up")}
              className="absolute top-2 left-1/2 -translate-x-1/2 z-20 bg-background/90 border shadow-md rounded-full p-1.5 hover:bg-accent transition-colors backdrop-blur-sm"
              title="Scroll Up"
            >
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            </button>

            {/* Scroll Down Arrow */}
            <button
              onClick={() => scrollTo("down")}
              className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 bg-background/90 border shadow-md rounded-full p-1.5 hover:bg-accent transition-colors backdrop-blur-sm"
              title="Scroll Down"
            >
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>

            {/* Scroll Container */}
            <div
              ref={scrollContainerRef}
              className="h-full w-full overflow-y-auto p-4"
            >
              <div className="columns-responsive gap-4 pb-4 w-full">
                {filteredImages.map((img, index) => (
                  <ImageCard
                    key={index}
                    img={img}
                    isSelected={selectedUrls.has(img.url)}
                    onToggleSelect={handleToggleSelect}
                    onDownload={downloadImage}
                    onHighlight={highlightImage}
                  />
                ))}
              </div>
              {loading && images.length > 0 && (
                <div className="flex justify-center pb-4">
                  <div className="bg-card border shadow-lg rounded-full px-4 py-1.5 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span className="text-xs font-medium">
                      {t("fetchingMore")}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-t bg-card shrink-0">
        {/* Left Side: Select All Checkbox */}
        {images.length > 0 && (
          <div className="flex items-center gap-2">
            <input
              ref={bottomCheckboxRef}
              id="select-all-bottom"
              type="checkbox"
              checked={isAllSelected}
              onChange={handleToggleAll}
              className="w-4 h-4 accent-primary cursor-pointer rounded"
            />
            <label
              htmlFor="select-all-bottom"
              className="text-xs font-medium leading-none cursor-pointer text-muted-foreground select-none"
            >
              {selectedFilteredCount} / {filteredUrls.length}
            </label>
          </div>
        )}

        {/* Right Side: Action Buttons (Icons only + Zip dropdown) */}
        <div className="flex items-center gap-2 ml-auto">
          <Button
            size="icon"
            variant="outline"
            onClick={copyAllUrls}
            disabled={selectedFilteredCount === 0 || zipping}
            title={`${t("copyAllUrls")} (${selectedFilteredCount})`}
            className="h-8 w-8"
          >
            {copiedAll ? (
              <Check className="w-4 h-4 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>

          <Button
            size="icon"
            variant="outline"
            onClick={performExtraction}
            disabled={(loading && images.length === 0) || zipping}
            title={t("refresh")}
            className="h-8 w-8"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>

          <div className="flex items-center rounded-md overflow-hidden bg-primary text-primary-foreground hover:bg-primary/90 transition-colors h-8">
            <Button
              size="sm"
              onClick={() => downloadAllAsZip()}
              disabled={
                selectedFilteredCount === 0 ||
                (loading && images.length === 0) ||
                zipping
              }
              title={`${t("downloadSelected")} (${selectedFilteredCount})`}
              className="h-full bg-transparent hover:bg-white/10 text-primary-foreground rounded-none border-none shadow-none px-2.5"
            >
              {zipping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={
                  selectedFilteredCount === 0 ||
                  (loading && images.length === 0) ||
                  zipping
                }
              >
                <div
                  className="h-full w-6 hover:bg-white/10 flex items-center justify-center cursor-pointer border-l border-white/20"
                  title={t("convertAndDownload")}
                >
                  <ChevronDown className="w-3 h-3" />
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-40 bg-popover/95 backdrop-blur-md"
              >
                <DropdownMenuItem
                  onClick={() => downloadAllAsZip()}
                  className="cursor-pointer"
                >
                  {t("original")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => downloadAllAsZip("image/png", "png")}
                  className="cursor-pointer"
                >
                  PNG
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => downloadAllAsZip("image/jpeg", "jpg")}
                  className="cursor-pointer"
                >
                  JPG
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => downloadAllAsZip("image/webp", "webp")}
                  className="cursor-pointer"
                >
                  WEBP
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}
