import { useEffect, useState, useMemo, useRef } from "react";
import {
  Loader2,
  Filter,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  Download,
  Copy,
  Check,
  Heart,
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
import { Checkbox } from "@/components/ui/checkbox";
import { DonateDialog } from "@/components/DonateDialog";
import { useTranslation } from "./i18n";

export default function App() {
  const { t } = useTranslation();
  const [images, setImages] = useState<ImageInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
  const [zipping, setZipping] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [donateOpen, setDonateOpen] = useState(true);

  // Element selector state
  const [isSelectingElement, setIsSelectingElement] = useState(false);
  const [elementFilterUrls, setElementFilterUrls] = useState<Set<string> | null>(null);

  // Realtime monitoring setting (persisted)
  const [realtimeMonitoring, setRealtimeMonitoringState] = useState<boolean>(() => {
    try {
      return localStorage.getItem("realtime_monitoring") === "true";
    } catch {
      return false;
    }
  });
  const setRealtimeMonitoring = (val: boolean) => {
    setRealtimeMonitoringState(val);
    try {
      localStorage.setItem("realtime_monitoring", String(val));
    } catch {
      // ignore
    }
  };


  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [minWidth, setMinWidth] = useState("");
  const [maxWidth, setMaxWidth] = useState("");
  const [minHeight, setMinHeight] = useState("");
  const [maxHeight, setMaxHeight] = useState("");
  const [minSizeKb, setMinSizeKb] = useState("");
  const [maxSizeKb, setMaxSizeKb] = useState("");
  const [orientationFilter, setOrientationFilter] = useState("ALL");
  const [formatFilter, setFormatFilter] = useState("ALL");
  const [domainFilter, setDomainFilter] = useState("ALL");
  const [colorFilter, setColorFilter] = useState("ALL");

  // Scroll arrows state
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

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

  // Element selection: inject picker into active tab
  const startElementSelection = () => {
    if (!chrome?.tabs || !chrome?.scripting) return;
    setIsSelectingElement(true);

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab?.id) {
        setIsSelectingElement(false);
        return;
      }

      chrome.scripting.executeScript(
        {
          target: { tabId: activeTab.id },
          func: () => {
            return new Promise<string[] | null>((resolve) => {
              const overlay = document.createElement("div");
              overlay.style.cssText =
                "position:fixed;inset:0;z-index:2147483647;cursor:crosshair;pointer-events:all;";
              document.body.appendChild(overlay);

              const highlight = document.createElement("div");
              highlight.style.cssText =
                "position:absolute;border:2px solid #3b82f6;background:rgba(59,130,246,0.1);pointer-events:none;z-index:2147483647;transition:all 0.08s ease;";
              document.body.appendChild(highlight);

              const tip = document.createElement("div");
              tip.style.cssText =
                "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(0,0,0,0.8);color:white;padding:6px 16px;border-radius:8px;font:13px system-ui;pointer-events:none;white-space:nowrap;";
              tip.textContent = "Click element to filter images | ESC to cancel";
              document.body.appendChild(tip);

              let currentTarget: Element | null = null;

              const updateHighlight = (el: Element) => {
                const rect = el.getBoundingClientRect();
                highlight.style.top = rect.top + "px";
                highlight.style.left = rect.left + "px";
                highlight.style.width = rect.width + "px";
                highlight.style.height = rect.height + "px";
              };

              const onMouseMove = (e: MouseEvent) => {
                overlay.style.pointerEvents = "none";
                const el = document.elementFromPoint(e.clientX, e.clientY);
                overlay.style.pointerEvents = "all";
                if (el && el !== highlight && el !== tip) {
                  currentTarget = el;
                  updateHighlight(el);
                }
              };

              const cleanup = () => {
                overlay.remove();
                highlight.remove();
                tip.remove();
                overlay.removeEventListener("mousemove", onMouseMove);
                overlay.removeEventListener("click", onClick);
                document.removeEventListener("keydown", onKeydown);
              };

              const onClick = () => {
                if (!currentTarget) return;
                const imgs = currentTarget.querySelectorAll("img");
                const urls: string[] = [];
                imgs.forEach((img) => {
                  if (img.src && img.src.startsWith("http") && !urls.includes(img.src)) {
                    urls.push(img.src);
                  }
                });
                cleanup();
                resolve(urls);
              };

              const onKeydown = (e: KeyboardEvent) => {
                if (e.key === "Escape") {
                  cleanup();
                  resolve(null);
                }
              };

              overlay.addEventListener("mousemove", onMouseMove);
              overlay.addEventListener("click", onClick);
              document.addEventListener("keydown", onKeydown);
            });
          },
        },
        (results) => {
          setIsSelectingElement(false);
          if (results?.[0]?.result) {
            const urls = results[0].result as string[];
            if (urls.length > 0) {
              setElementFilterUrls(new Set(urls));
            }
          }
        }
      );
    });
  };

  // Keep an always-fresh reference to performExtraction so realtime monitoring
  // listeners (registered once) always call the latest version.
  const performExtractionRef = useRef(performExtraction);
  performExtractionRef.current = performExtraction;

  // Realtime monitoring: react to tab switches, navigation, and DOM mutations.
  useEffect(() => {
    if (!realtimeMonitoring) return;
    if (!chrome?.tabs || !chrome?.scripting || !chrome?.runtime) return;

    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    let observedTabId: number | undefined;

    const triggerRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        performExtractionRef.current();
      }, 500);
    };

    const injectObserver = (tabId: number) => {
      chrome.scripting
        .executeScript({
          target: { tabId },
          func: () => {
            type MonitorState = {
              observer: MutationObserver;
              timer: ReturnType<typeof setTimeout> | null;
            };
            const w = window as Window & { __imgMonitor?: MonitorState };
            if (w.__imgMonitor) return;

            const state: MonitorState = {
              observer: null as unknown as MutationObserver,
              timer: null,
            };

            const notify = () => {
              if (state.timer) clearTimeout(state.timer);
              state.timer = setTimeout(() => {
                try {
                  chrome.runtime.sendMessage({ type: "IMG_CONTENT_CHANGED" });
                } catch {
                  // ignore — extension may be reloading
                }
              }, 600);
            };

            state.observer = new MutationObserver((mutations) => {
              for (const m of mutations) {
                if (m.type === "childList") {
                  for (const node of m.addedNodes) {
                    if (node.nodeName === "IMG") return notify();
                    if (node.nodeType === 1) {
                      const el = node as Element;
                      if (el.querySelector && el.querySelector("img"))
                        return notify();
                    }
                  }
                } else if (
                  m.type === "attributes" &&
                  (m.target as Element).nodeName === "IMG" &&
                  m.attributeName === "src"
                ) {
                  return notify();
                }
              }
            });

            state.observer.observe(document.body, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: ["src"],
            });

            w.__imgMonitor = state;
          },
        })
        .catch(() => {
          // Restricted page (chrome://, store, etc.) — silently ignore.
        });
    };

    const removeObserver = (tabId: number) => {
      chrome.scripting
        .executeScript({
          target: { tabId },
          func: () => {
            type MonitorState = {
              observer: MutationObserver;
              timer: ReturnType<typeof setTimeout> | null;
            };
            const w = window as Window & { __imgMonitor?: MonitorState };
            if (w.__imgMonitor) {
              w.__imgMonitor.observer.disconnect();
              if (w.__imgMonitor.timer) clearTimeout(w.__imgMonitor.timer);
              w.__imgMonitor = undefined;
            }
          },
        })
        .catch(() => {});
    };

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab?.id != null) {
        observedTabId = tab.id;
        injectObserver(tab.id);
      }
    });

    const onActivated = (info: chrome.tabs.OnActivatedInfo) => {
      if (observedTabId != null && observedTabId !== info.tabId) {
        removeObserver(observedTabId);
      }
      observedTabId = info.tabId;
      injectObserver(info.tabId);
      triggerRefresh();
    };

    const onUpdated = (
      tabId: number,
      changeInfo: chrome.tabs.OnUpdatedInfo,
      tab: chrome.tabs.Tab,
    ) => {
      if (!tab.active) return;
      if (changeInfo.status === "complete") {
        observedTabId = tabId;
        injectObserver(tabId);
        triggerRefresh();
      }
    };

    const onMessage = (message: unknown) => {
      if (
        message &&
        typeof message === "object" &&
        (message as { type?: string }).type === "IMG_CONTENT_CHANGED"
      ) {
        triggerRefresh();
      }
    };

    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.runtime.onMessage.addListener(onMessage);

    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.runtime.onMessage.removeListener(onMessage);
      if (debounceTimer) clearTimeout(debounceTimer);
      if (observedTabId != null) removeObserver(observedTabId);
    };
  }, [realtimeMonitoring]);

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
            type HighlightState = { blocker: HTMLElement; overlay: HTMLElement; intervalId: ReturnType<typeof setInterval>; timeoutId: ReturnType<typeof setTimeout> };
            const w = window as Window & { __imgHighlight?: HighlightState };

            // Clean up any existing highlight immediately
            if (w.__imgHighlight) {
              const prev = w.__imgHighlight;
              clearInterval(prev.intervalId);
              clearTimeout(prev.timeoutId);
              prev.blocker.remove();
              prev.overlay.remove();
              w.__imgHighlight = undefined;
            }

            const imgs = document.querySelectorAll("img");
            for (const img of imgs) {
              if (img.src === src) {
                img.scrollIntoView({ behavior: "smooth", block: "center" });

                const blocker = document.createElement("div");
                blocker.style.position = "fixed";
                blocker.style.inset = "0";
                blocker.style.zIndex = "2147483646";
                blocker.style.pointerEvents = "all";
                blocker.style.cursor = "not-allowed";
                document.body.appendChild(blocker);

                const overlay = document.createElement("div");
                overlay.style.position = "fixed";
                overlay.style.backgroundColor = "rgba(59, 130, 246, 0.15)";
                overlay.style.border = "3px solid #3b82f6";
                overlay.style.boxShadow = "0 0 0 9999px rgba(0, 0, 0, 0.65)";
                overlay.style.zIndex = "2147483647";
                overlay.style.pointerEvents = "none";
                overlay.style.transition = "opacity 0.15s ease";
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

                const timeoutId = setTimeout(() => {
                  overlay.style.opacity = "0";
                  blocker.remove();
                  setTimeout(() => {
                    clearInterval(intervalId);
                    overlay.remove();
                    if (w.__imgHighlight?.overlay === overlay) w.__imgHighlight = undefined;
                  }, 150);
                }, 2500);

                w.__imgHighlight = { blocker, overlay, intervalId, timeoutId };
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

  const availableDomains = useMemo(() => {
    const domains = new Set<string>();
    for (const img of images) {
      try {
        domains.add(new URL(img.url).hostname);
      } catch {
        // ignore malformed URLs
      }
    }
    return Array.from(domains).sort();
  }, [images]);

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      // Element selector filter
      if (elementFilterUrls && !elementFilterUrls.has(img.url)) return false;

      if (
        searchQuery &&
        !img.url.toLowerCase().includes(searchQuery.toLowerCase())
      )
        return false;
      if (formatFilter !== "ALL" && img.format !== formatFilter) return false;
      if (domainFilter !== "ALL") {
        try {
          if (new URL(img.url).hostname !== domainFilter) return false;
        } catch {
          return false;
        }
      }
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
      if (minSizeKb || maxSizeKb) {
        if (img.size == null) return false;
        const sizeKb = img.size / 1024;
        if (minSizeKb) {
          const minS = parseFloat(minSizeKb);
          if (!isNaN(minS) && sizeKb < minS) return false;
        }
        if (maxSizeKb) {
          const maxS = parseFloat(maxSizeKb);
          if (!isNaN(maxS) && sizeKb > maxS) return false;
        }
      }
      if (colorFilter !== "ALL" && img.colorName !== colorFilter) return false;
      return true;
    });
  }, [
    images,
    elementFilterUrls,
    searchQuery,
    formatFilter,
    domainFilter,
    orientationFilter,
    minWidth,
    maxWidth,
    minHeight,
    maxHeight,
    minSizeKb,
    maxSizeKb,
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

  // Track whether the image list can scroll up / down so the matching arrow
  // can be hidden at the edges. Recomputes on scroll, on content change, and
  // on element resize.
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const threshold = 2;
      setCanScrollUp(scrollTop > threshold);
      setCanScrollDown(scrollTop + clientHeight < scrollHeight - threshold);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener("scroll", update);
      resizeObserver.disconnect();
    };
  }, [filteredImages.length]);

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
        minSizeKb={minSizeKb}
        setMinSizeKb={setMinSizeKb}
        maxSizeKb={maxSizeKb}
        setMaxSizeKb={setMaxSizeKb}
        formatFilter={formatFilter}
        setFormatFilter={setFormatFilter}
        domainFilter={domainFilter}
        setDomainFilter={setDomainFilter}
        availableDomains={availableDomains}
        orientationFilter={orientationFilter}
        setOrientationFilter={setOrientationFilter}
        colorFilter={colorFilter}
        setColorFilter={setColorFilter}
        availableFormats={availableFormats}
        realtimeMonitoring={realtimeMonitoring}
        setRealtimeMonitoring={setRealtimeMonitoring}
        onSelectElement={startElementSelection}
        isSelectingElement={isSelectingElement}
        hasElementFilter={elementFilterUrls !== null}
        onClearElementFilter={() => setElementFilterUrls(null)}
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
            {canScrollUp && (
              <button
                onClick={() => scrollTo("up")}
                className="absolute top-2 left-1/2 -translate-x-1/2 z-40 bg-background/90 border shadow-md rounded-full p-1.5 hover:bg-accent transition-colors backdrop-blur-sm animate-in fade-in duration-150"
                title="Scroll Up"
              >
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              </button>
            )}

            {/* Scroll Down Arrow */}
            {canScrollDown && (
              <button
                onClick={() => scrollTo("down")}
                className="absolute bottom-2 left-1/2 -translate-x-1/2 z-40 bg-background/90 border shadow-md rounded-full p-1.5 hover:bg-accent transition-colors backdrop-blur-sm animate-in fade-in duration-150"
                title="Scroll Down"
              >
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              </button>
            )}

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
            <Checkbox
              id="select-all-bottom"
              checked={isAllSelected}
              indeterminate={isIndeterminate}
              onCheckedChange={handleToggleAll}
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
            onClick={() => setDonateOpen(true)}
            title={t("donate")}
            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10 border-red-500/30"
          >
            <Heart className="w-4 h-4 fill-current" />
          </Button>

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

      <DonateDialog open={donateOpen} onClose={() => setDonateOpen(false)} />
    </div>
  );
}
