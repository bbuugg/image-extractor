import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type Language = "en" | "zh";

const getSystemLanguage = (): Language => {
  const saved = localStorage.getItem("app_lang");
  if (saved === "en" || saved === "zh") return saved;
  
  let systemLang = "en";
  if (typeof chrome !== "undefined" && chrome.i18n && chrome.i18n.getUILanguage) {
    systemLang = chrome.i18n.getUILanguage();
  } else {
    systemLang = navigator.language;
  }
  return systemLang.startsWith("zh") ? "zh" : "en";
};

export const TRANSLATIONS = {
  en: {
    appName: "Image Extractor",
    scanning: "Scanning and fetching metadata...",
    noImages: "No images found on this page.",
    noMatches: "No images match your filters.",
    tryScrolling: "Try scrolling down or interacting with the page to load more images.",
    fetchingMore: "Fetching more data...",
    refresh: "Refresh",
    scrollHostToTop: "Scroll page to top",
    scrollHostToBottom: "Scroll page to bottom",
    copyAllUrls: "Copy all URLs",
    downloadSelected: "Download selected",
    selectedCount: "selected / filtered",
    selectAll: "Select All",
    all: "All",
    none: "None",
    copied: "Copied!",
    copiedAll: "Copied all URLs!",
    downloadOriginal: "Download Original",
    convertAndDownload: "Convert and Download",
    saveAs: "Save as",
    copyUrl: "Copy URL",
    openInNewTab: "Open in new tab",
    reverseSearch: "Reverse Image Search",
    clickToLocate: "Click to locate on page",
    filtersTitle: "Filters",
    filterOptions: "Filter Options",
    resetAllFilters: "Reset All Filters",
    searchUrl: "Search URL",
    fuzzySearchPlaceholder: "Fuzzy search URL...",
    imageFormat: "Image Format",
    allFormats: "All Formats",
    domain: "Domain",
    allDomains: "All Domains",
    aspectRatio: "Aspect Ratio",
    allRatios: "All Ratios",
    portrait: "Portrait (Vertical)",
    landscape: "Landscape (Horizontal)",
    square: "Square (1:1)",
    dominantColor: "Dominant Color",
    allColors: "All Colors",
    resolutionRange: "Resolution Range (px)",
    fileSizeRange: "File Size Range (KB)",
    width: "Width",
    height: "Height",
    min: "Min",
    max: "Max",
    clear: "Clear",
    loading: "Loading...",
    original: "Original",
    settings: "Settings",
    settingsTitle: "Settings",
    language: "Language",
    realtimeMonitoring: "Realtime Monitoring",
    realtimeMonitoringDesc: "Auto-refresh the image list when you switch tabs or the page content changes.",
    monitoringActive: "Monitoring active",
    donate: "Donate",
    donateTitle: "Support the Developer",
    donateDesc: "If this extension is useful to you, please consider buying me a coffee. Scan the WeChat QR code below to donate.",
    alreadyDonated: "I've donated",
    maybeLater: "Maybe later",
    colorNames: {
      Red: "Red",
      Green: "Green",
      Blue: "Blue",
      Yellow: "Yellow",
      Orange: "Orange",
      Purple: "Purple",
      Pink: "Pink",
      Brown: "Brown",
      Black: "Black",
      White: "White",
      Gray: "Gray"
    } as Record<string, string>,
    selectElement: "Select Element",
    selectElementMode: "Click an element on the page to filter images",
    selectingElement: "Selecting...",
    clearElementFilter: "Clear Selection",
    elementFiltered: "Filtered by element"
  },
  zh: {
    appName: "网页图片提取器",
    scanning: "正在扫描并获取图片信息...",
    noImages: "当前页面未发现可用图片。",
    noMatches: "没有图片符合当前筛选条件。",
    tryScrolling: "尝试向下滚动网页或与网页交互以加载更多图片。",
    fetchingMore: "正在加载更多数据...",
    refresh: "刷新提取",
    scrollHostToTop: "滚动网页到顶部",
    scrollHostToBottom: "滚动网页到底部",
    copyAllUrls: "复制选中链接",
    downloadSelected: "下载选中图片",
    selectedCount: "个已选 / 过滤共",
    selectAll: "全选 / 反选",
    all: "全选",
    none: "无",
    copied: "已复制！",
    copiedAll: "已复制全部链接！",
    downloadOriginal: "下载原图",
    convertAndDownload: "格式转换并下载",
    saveAs: "另存为",
    copyUrl: "复制链接",
    openInNewTab: "在新标签页打开",
    reverseSearch: "以图搜图",
    clickToLocate: "点击在网页中高亮定位",
    filtersTitle: "筛选面板",
    filterOptions: "筛选条件",
    resetAllFilters: "重置所有筛选条件",
    searchUrl: "搜索链接",
    fuzzySearchPlaceholder: "模糊搜索 URL...",
    imageFormat: "图片格式",
    allFormats: "全部格式",
    domain: "域名",
    allDomains: "全部域名",
    aspectRatio: "宽高比例",
    allRatios: "全部比例",
    portrait: "纵向 (手机屏)",
    landscape: "横向 (电脑屏)",
    square: "正方形 (1:1)",
    dominantColor: "主色调",
    allColors: "全部颜色",
    resolutionRange: "分辨率范围 (像素)",
    fileSizeRange: "文件大小范围 (KB)",
    width: "宽度",
    height: "高度",
    min: "最小值",
    max: "最大值",
    clear: "清空",
    loading: "加载中...",
    original: "原始格式",
    settings: "设置",
    settingsTitle: "设置面板",
    language: "语言",
    realtimeMonitoring: "实时监控",
    realtimeMonitoringDesc: "开启后切换标签页或页面内容发生变化时，自动重新提取图片列表。",
    monitoringActive: "监控中",
    donate: "捐赠支持",
    donateTitle: "支持作者",
    donateDesc: "如果这个插件对你有帮助，欢迎请作者喝杯咖啡。扫描下方微信收款码即可捐赠。",
    alreadyDonated: "我已捐赠",
    maybeLater: "下次再说",
    colorNames: {
      Red: "红色",
      Green: "绿色",
      Blue: "蓝色",
      Yellow: "黄色",
      Orange: "橙色",
      Purple: "紫色",
      Pink: "粉色",
      Brown: "棕色",
      Black: "黑色",
      White: "白色",
      Gray: "灰色"
    } as Record<string, string>,
    selectElement: "选择元素",
    selectElementMode: "请点击页面上的元素来筛选图片",
    selectingElement: "选择中...",
    clearElementFilter: "清除选择",
    elementFiltered: "按元素筛选"
  }
};

type I18nContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof TRANSLATIONS.en) => string;
  translateColor: (colorName: string | null) => string;
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getSystemLanguage());

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("app_lang", lang);
  };

  const t = (key: keyof typeof TRANSLATIONS.en): string => {
    const dict = TRANSLATIONS[language];
    // fallback to English if not found
    return (dict[key] || TRANSLATIONS.en[key]) as string;
  };

  const translateColor = (colorName: string | null): string => {
    if (!colorName) return "Unknown";
    const dict = TRANSLATIONS[language];
    return dict.colorNames[colorName] || colorName;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, translateColor }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useTranslation must be used within an I18nProvider");
  }
  return context;
}
