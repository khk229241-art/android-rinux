import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  BookOpen,
  Code2,
  Cpu,
  Download,
  FileBox,
  FolderOpen,
  Globe,
  Keyboard,
  Layers,
  Lock,
  Maximize2,
  MessageSquareCode,
  Minus,
  Moon,
  MousePointer2,
  Package,
  PictureInPicture2,
  Play,
  RotateCw,
  Search,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Terminal as TerminalIcon,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { DESKTOP_LABELS, DISTRO_LABELS } from '../../data/installerScripts';
import { WALLPAPERS } from '../../data/packages';
import { AppId, InstalledShortcut, LinuxPackage, SystemState, VfsNode } from '../../types/os';
import {
  getIconPackClasses,
  getIconShapeClass,
  getShortcutPackStyle,
} from '../../utils/iconTheme';
import { ApkBridgeApp, InstalledApk } from '../apps/ApkBridgeApp';
import { DocsApp } from '../apps/DocsApp';
import { EditorApp } from '../apps/EditorApp';
import { FilesApp } from '../apps/FilesApp';
import { FirefoxApp } from '../apps/FirefoxApp';
import { InstallerApp } from '../apps/InstallerApp';
import { LocalAiApp } from '../apps/LocalAiApp';
import { MonitorApp } from '../apps/MonitorApp';
import { PackagesApp } from '../apps/PackagesApp';
import { PlayStoreApp } from '../apps/PlayStoreApp';
import { SettingsApp } from '../apps/SettingsApp';
import { TerminalApp } from '../apps/TerminalApp';
import { VmApp } from '../apps/VmApp';
import {
  GboardModSettings,
  loadGboardSettings,
  saveGboardSettings,
} from '../../types/keyboard';
import { GboardKeyboard } from './GboardKeyboard';
import { TouchInputDeck } from './TouchInputDeck';

interface PhoneOSProps {
  systemState: SystemState;
  onUpdateState: (patch: Partial<SystemState>) => void;
  fsRoot: VfsNode;
  setFsRoot: React.Dispatch<React.SetStateAction<VfsNode>>;
  packages: LinuxPackage[];
  installingPkgId: string | null;
  onTogglePackage: (pkgId: string, install: boolean) => void;
  onResetOs: () => void;
  isFullscreen: boolean;
}

interface AppMeta {
  id: AppId;
  name: string;
  gradient: string;
  icon: React.ComponentType<{ className?: string }>;
}

const APPS: AppMeta[] = [
  { id: 'vm', name: 'VM 체험', gradient: 'from-zinc-700 to-zinc-950', icon: Cpu },
  { id: 'localai', name: '로컬 AI', gradient: 'from-blue-600 to-indigo-700', icon: MessageSquareCode },
  { id: 'firefox', name: 'Firefox', gradient: 'from-orange-500 to-rose-600', icon: Globe },
  { id: 'playstore', name: 'Play 스토어', gradient: 'from-emerald-500 to-sky-600', icon: ShoppingBag },
  { id: 'apk', name: 'APK 설치', gradient: 'from-teal-500 to-emerald-700', icon: FileBox },
  { id: 'terminal', name: '터미널', gradient: 'from-zinc-800 to-zinc-950', icon: TerminalIcon },
  { id: 'files', name: '파일', gradient: 'from-sky-500 to-blue-600', icon: FolderOpen },
  { id: 'packages', name: '패키지', gradient: 'from-indigo-500 to-blue-700', icon: Package },
  { id: 'editor', name: '코드', gradient: 'from-emerald-500 to-teal-700', icon: Code2 },
  { id: 'monitor', name: '모니터', gradient: 'from-slate-700 to-slate-900', icon: Activity },
  { id: 'installer', name: '설치 파일', gradient: 'from-blue-600 to-indigo-800', icon: Smartphone },
  { id: 'docs', name: '가이드', gradient: 'from-amber-500 to-orange-600', icon: BookOpen },
  { id: 'settings', name: '설정', gradient: 'from-zinc-500 to-zinc-700', icon: Settings },
];

const DOCK_APPS: AppId[] = ['firefox', 'playstore', 'terminal', 'installer'];

const SHORTCUTS_STORAGE_KEY = 'linos_shortcuts_v1';

const DEFAULT_HOME_SHORTCUTS: InstalledShortcut[] = [
  {
    id: 'pkg-firefox-apk',
    name: 'Firefox APK',
    kind: 'apk',
    accentColor: '#ea580c',
    subtitle: 'org.mozilla.firefox · 기본 브라우저',
    targetApp: 'firefox',
  },
  {
    id: 'pkg-wine-box64',
    name: 'Wine+Box64',
    kind: 'wine',
    accentColor: '#7c3aed',
    subtitle: 'Windows (.exe) 호환 레이어',
    command: 'linos-wine-run notepad.exe',
  },
];

const SHORTCUT_KIND_LABEL: Record<InstalledShortcut['kind'], string> = {
  pkg: '리눅스 패키지',
  apk: 'Android APK',
  play: 'Play 스토어 앱',
  wine: 'Wine (.exe)',
  cli: 'CLI 도구',
};

const ICONS_PER_PAGE = 24;

type HomeItem =
  | { kind: 'builtin'; app: AppMeta }
  | { kind: 'shortcut'; shortcut: InstalledShortcut };

export const PhoneOS: React.FC<PhoneOSProps> = ({
  systemState,
  onUpdateState,
  fsRoot,
  setFsRoot,
  packages,
  installingPkgId,
  onTogglePackage,
  onResetOs,
  isFullscreen,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [homePage, setHomePage] = useState<number>(0);
  const [controlCenterOpen, setControlCenterOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [appSwitcherOpen, setAppSwitcherOpen] = useState(false);
  const [touchpadOpen, setTouchpadOpen] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 });
  const [clickRipple, setClickRipple] = useState<'left' | 'right' | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Auto-rotate & landscape orientation state
  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('linos_rotation_v1');
      if (saved) return Boolean(JSON.parse(saved).autoRotate ?? true);
    } catch {
      // ignore
    }
    return true;
  });
  const [isLandscape, setIsLandscape] = useState<boolean>(false);

  // Samsung Pop-up View / Xiaomi Floating Window state (triggered only from Running Apps)
  const [floatingPickerMode, setFloatingPickerMode] = useState(false);
  const [popupApp, setPopupApp] = useState<AppId | null>(null);
  const [popupMinimized, setPopupMinimized] = useState<boolean>(false);
  const [popupSize, setPopupSize] = useState<'sm' | 'md'>('sm');
  const [popupPos, setPopupPos] = useState<{ x: number; y: number }>({ x: 24, y: 64 });
  const popupDragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  // Modded Gboard (number-first default + unlimited clipboard)
  const [gboardSettings, setGboardSettings] = useState<GboardModSettings>(() =>
    loadGboardSettings(),
  );
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const lastFocusedInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const updateGboardSettings = (patch: Partial<GboardModSettings>) => {
    setGboardSettings((prev) => {
      const next = { ...prev, ...patch };
      saveGboardSettings(next);
      return next;
    });
  };

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (
        (target instanceof HTMLInputElement &&
          !['range', 'checkbox', 'radio', 'file', 'color', 'button', 'submit'].includes(
            target.type,
          )) ||
        target instanceof HTMLTextAreaElement
      ) {
        if (screenRef.current?.contains(target)) {
          lastFocusedInputRef.current = target;
        }
      }
    };

    const onCopy = () => {
      const selected = window.getSelection()?.toString().trim();
      if (!selected) return;
      setGboardSettings((prev) => {
        const deduped = prev.clipboardItems.filter((item) => item.text !== selected);
        const next: GboardModSettings = {
          ...prev,
          clipboardItems: [
            {
              id: `clip-${Date.now()}`,
              text: selected,
              createdAt: Date.now(),
              pinned: false,
            },
            ...deduped,
          ],
        };
        saveGboardSettings(next);
        return next;
      });
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('copy', onCopy);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('copy', onCopy);
    };
  }, []);

  const setNativeInputValue = (el: HTMLInputElement | HTMLTextAreaElement, nextVal: string) => {
    const proto =
      el instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, nextVal);
    else el.value = nextVal;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const handleKeyboardInsert = (text: string) => {
    const el = lastFocusedInputRef.current;
    if (!el || !document.body.contains(el)) {
      showToast(`입력됨: ${text} (입력창 선택 후 사용)`);
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const nextVal = el.value.slice(0, start) + text + el.value.slice(end);
    setNativeInputValue(el, nextVal);
    el.focus();
    const caret = start + text.length;
    try {
      el.setSelectionRange(caret, caret);
    } catch {
      // ignore unsupported input types
    }
  };

  const handleKeyboardBackspace = () => {
    const el = lastFocusedInputRef.current;
    if (!el || !document.body.contains(el)) return;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    if (start === 0 && end === 0) return;
    const nextVal =
      start !== end
        ? el.value.slice(0, start) + el.value.slice(end)
        : el.value.slice(0, start - 1) + el.value.slice(end);
    setNativeInputValue(el, nextVal);
    el.focus();
    const caret = start !== end ? start : Math.max(0, start - 1);
    try {
      el.setSelectionRange(caret, caret);
    } catch {
      // ignore unsupported input types
    }
  };

  const handleKeyboardEnter = () => {
    const el = lastFocusedInputRef.current;
    if (!el || !document.body.contains(el)) {
      setKeyboardOpen(false);
      return;
    }
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    if (el instanceof HTMLTextAreaElement) {
      handleKeyboardInsert('\n');
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('linos_rotation_v1', JSON.stringify({ autoRotate }));
    } catch {
      // ignore
    }
  }, [autoRotate]);

  useEffect(() => {
    if (!autoRotate || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 600px)');
    const apply = () => setIsLandscape(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [autoRotate]);

  const openAsPopup = (appId: AppId) => {
    setPopupApp(appId);
    setPopupMinimized(false);
    setPopupPos({ x: isLandscape ? 220 : 28, y: isLandscape ? 38 : 68 });
    setAppSwitcherOpen(false);
    setFloatingPickerMode(false);
    setControlCenterOpen(false);
    showToast(`${APPS.find((a) => a.id === appId)?.name ?? appId} 팝업 창으로 열림`);
  };

  const onPopupDragStart = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    popupDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: popupPos.x,
      originY: popupPos.y,
    };
  };

  const onPopupDragMove = (e: React.PointerEvent) => {
    if (!popupDragRef.current) return;
    const dx = e.clientX - popupDragRef.current.startX;
    const dy = e.clientY - popupDragRef.current.startY;
    const maxW = isLandscape ? 700 : 320;
    const maxH = isLandscape ? 320 : 620;
    setPopupPos({
      x: Math.max(4, Math.min(maxW, popupDragRef.current.originX + dx)),
      y: Math.max(36, Math.min(maxH, popupDragRef.current.originY + dy)),
    });
  };

  const onPopupDragEnd = () => {
    popupDragRef.current = null;
  };

  const [editorTargetPath, setEditorTargetPath] = useState<string | null>(null);
  const [selectedApkPath, setSelectedApkPath] = useState<string | null>(null);
  const [installedApks, setInstalledApks] = useState<InstalledApk[]>([
    {
      id: 'default-firefox-apk',
      name: 'firefox-133-arm64.apk',
      sizeLabel: '92.4 MB',
      runtime: 'Android 브리지 (Termux)',
      installedAt: '기본 포함',
    },
  ]);
  const [homeShortcuts, setHomeShortcuts] = useState<InstalledShortcut[]>(() => {
    try {
      const saved = localStorage.getItem(SHORTCUTS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as InstalledShortcut[];
    } catch {
      // ignore storage errors
    }
    return DEFAULT_HOME_SHORTCUTS;
  });
  const [activeShortcut, setActiveShortcut] = useState<InstalledShortcut | null>(null);
  const [pendingTerminalCmd, setPendingTerminalCmd] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SHORTCUTS_STORAGE_KEY, JSON.stringify(homeShortcuts));
    } catch {
      // ignore storage errors
    }
  }, [homeShortcuts]);

  const screenRef = useRef<HTMLDivElement>(null);
  const homeSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const gestureStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 1900);
  };

  const wallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === systemState.wallpaperId) || WALLPAPERS[0],
    [systemState.wallpaperId],
  );

  const timeStr = useMemo(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }, [now]);

  const dateStr = useMemo(() => {
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    return `${now.getMonth() + 1}월 ${now.getDate()}일 ${days[now.getDay()]}`;
  }, [now]);

  const openApp = (appId: AppId) => {
    setAppSwitcherOpen(false);
    setFloatingPickerMode(false);
    setSpotlightOpen(false);
    setControlCenterOpen(false);
    const nextRecent = [appId, ...systemState.recentApps.filter((a) => a !== appId)].slice(0, 6);
    onUpdateState({ isLocked: false, activeApp: appId, recentApps: nextRecent });
  };

  const goHome = () => {
    setAppSwitcherOpen(false);
    setFloatingPickerMode(false);
    setControlCenterOpen(false);
    setSpotlightOpen(false);
    onUpdateState({ activeApp: null });
  };

  const handleOpenInEditor = (absPath: string) => {
    setEditorTargetPath(absPath);
    openApp('editor');
  };

  const handleOpenApk = (absPath: string) => {
    setSelectedApkPath(absPath);
    openApp('apk');
  };

  const handleRunInTerminal = (command: string) => {
    setPendingTerminalCmd(command);
    openApp('terminal');
  };

  const addShortcut = (shortcut: InstalledShortcut) => {
    let addedPage = 0;
    let isNew = false;
    setHomeShortcuts((prev) => {
      const exists = prev.some((item) => item.id === shortcut.id);
      if (exists) return prev;
      isNew = true;
      const totalAfter = APPS.length + prev.length + 1;
      addedPage = Math.ceil(totalAfter / ICONS_PER_PAGE);
      return [...prev, shortcut];
    });
    if (isNew) {
      showToast(`${addedPage}페이지에 아이콘 추가됨: ${shortcut.name}`);
    } else {
      showToast(`홈 화면에 아이콘 추가됨: ${shortcut.name}`);
    }
  };

  const removeShortcut = (id: string) => {
    setHomeShortcuts((prev) => prev.filter((item) => item.id !== id));
    setActiveShortcut((curr) => (curr && curr.id === id ? null : curr));
  };

  const handleTogglePackageWithShortcut = (pkgId: string, install: boolean) => {
    onTogglePackage(pkgId, install);
    const pkg = packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    const shortcutId = `pkg-${pkg.id}`;
    if (install) {
      addShortcut({
        id: shortcutId,
        name: pkg.name.split(' ')[0].slice(0, 12),
        kind: pkg.category === 'compat' ? 'wine' : 'pkg',
        accentColor: pkg.accentColor,
        command: pkg.commandExample,
        subtitle: `${pkg.source || 'apt'} · v${pkg.version}`,
        targetApp: pkg.id === 'firefox-apk' ? 'firefox' : undefined,
      });
    } else {
      removeShortcut(shortcutId);
      showToast(`홈 화면에서 아이콘 제거됨: ${pkg.name}`);
    }
  };

  const handleLaunchShortcut = (sc: InstalledShortcut) => {
    setActiveShortcut(null);
    if (sc.targetApp) {
      openApp(sc.targetApp);
    } else if (sc.command) {
      handleRunInTerminal(sc.command);
    } else {
      openApp('apk');
    }
  };

  const handleResetAll = () => {
    setHomeShortcuts(DEFAULT_HOME_SHORTCUTS);
    setActiveShortcut(null);
    onResetOs();
  };

  const iconPack = systemState.iconPack || 'ios-vibrant';
  const iconShape = systemState.iconShape || 'squircle';
  const iconShapeClass = getIconShapeClass(iconShape);

  // Virtual touchpad click -> real DOM click at cursor position inside the phone screen!
  const handleVirtualClick = (button: 'left' | 'right') => {
    setClickRipple(button);
    window.setTimeout(() => setClickRipple(null), 260);

    if (!screenRef.current) return;
    const rect = screenRef.current.getBoundingClientRect();
    const clientX = rect.left + (rect.width * cursorPos.x) / 100;
    const clientY = rect.top + (rect.height * cursorPos.y) / 100;

    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    if (el && screenRef.current.contains(el)) {
      if (button === 'right') {
        showToast('우클릭 컨텍스트 이벤트 전송됨');
      } else {
        el.click();
      }
    }
  };

  const handleVirtualScroll = (deltaY: number) => {
    if (!screenRef.current) return;
    const scrollable = screenRef.current.querySelector('.os-scroll');
    if (scrollable) {
      scrollable.scrollBy({ top: deltaY, behavior: 'smooth' });
    }
  };

  const handleShortcutAction = (action: string) => {
    if (action === 'Super+Space') {
      setSpotlightOpen((v) => !v);
      return;
    }
    if (action === 'Alt+Tab') {
      setAppSwitcherOpen((v) => !v);
      return;
    }
    if (action === 'Ctrl+L') {
      if (systemState.activeApp === 'terminal') {
        setPendingTerminalCmd('clear');
      } else {
        showToast('단축키 전송: Ctrl+L');
      }
      return;
    }
    if (action === 'Ctrl+C') {
      showToast('인터럽트 시그널 전송: SIGINT (Ctrl+C)');
      return;
    }
    if (action === 'Tab' && systemState.activeApp === 'terminal') {
      setPendingTerminalCmd('ls');
      return;
    }
    showToast(`가상 키 입력: ${action}`);
  };

  // Bottom Home Indicator swipe gestures (Up -> Home, Left/Right -> Switch App)
  const onGesturePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    gestureStart.current = { x: e.clientX, y: e.clientY };
  };

  const onGesturePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!gestureStart.current) return;
    const dx = e.clientX - gestureStart.current.x;
    const dy = e.clientY - gestureStart.current.y;
    gestureStart.current = null;

    if (dy < -24) {
      if (systemState.isLocked) {
        onUpdateState({ isLocked: false });
      } else if (systemState.activeApp) {
        goHome();
      } else {
        setAppSwitcherOpen((v) => !v);
      }
      return;
    }

    if (Math.abs(dx) > 36 && !systemState.isLocked) {
      const list = systemState.recentApps;
      if (list.length > 0) {
        const currIdx = systemState.activeApp ? list.indexOf(systemState.activeApp) : -1;
        const nextIdx = dx < 0 ? (currIdx + 1) % list.length : (currIdx - 1 + list.length) % list.length;
        openApp(list[nextIdx]);
        return;
      }
    }

    // Simple tap fallback on home indicator
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      if (systemState.isLocked) {
        onUpdateState({ isLocked: false });
      } else if (systemState.activeApp || appSwitcherOpen) {
        goHome();
      }
    }
  };

  // Home Screen horizontal page swipe
  const onHomePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    homeSwipeStart.current = { x: e.clientX, y: e.clientY };
  };

  const homePages = useMemo<HomeItem[][]>(() => {
    const items: HomeItem[] = [
      ...APPS.map((app) => ({ kind: 'builtin' as const, app })),
      ...homeShortcuts.map((shortcut) => ({ kind: 'shortcut' as const, shortcut })),
    ];
    const pages: HomeItem[][] = [];
    for (let i = 0; i < items.length; i += ICONS_PER_PAGE) {
      pages.push(items.slice(i, i + ICONS_PER_PAGE));
    }
    return pages.length > 0 ? pages : [[]];
  }, [homeShortcuts]);

  const totalPages = homePages.length;

  useEffect(() => {
    if (homePage >= totalPages) {
      setHomePage(Math.max(0, totalPages - 1));
    }
  }, [homePage, totalPages]);

  const onHomePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!homeSwipeStart.current) return;
    const dx = e.clientX - homeSwipeStart.current.x;
    const dy = e.clientY - homeSwipeStart.current.y;
    homeSwipeStart.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) setHomePage((p) => Math.min(totalPages - 1, p + 1));
      else setHomePage((p) => Math.max(0, p - 1));
    } else if (dy > 55 && Math.abs(dy) > Math.abs(dx)) {
      setSpotlightOpen(true);
    }
  };

  const spotlightResults = useMemo(() => {
    const q = spotlightQuery.trim().toLowerCase();
    const matchedApps = APPS.filter((a) => !q || a.name.toLowerCase().includes(q) || a.id.includes(q));
    const matchedShortcuts = homeShortcuts.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || (s.subtitle || '').toLowerCase().includes(q),
    );
    const commands = [
      'neofetch',
      'firefox',
      'linos-vram-pool 60',
      'linos-hf-pull',
      'linos-cli-install antigravity',
      'linos-ai-serve',
      'llama-cli',
      'linos-apk-install',
      'linos-wine-run',
      'linos-optimize',
      'linos-playstore',
      'setup-waydroid-playstore',
      'start-linos',
    ].filter((c) => !q || c.includes(q));
    return { matchedApps, matchedShortcuts, commands };
  }, [spotlightQuery, homeShortcuts]);

  const activePkgInstalling = packages.find((p) => p.id === installingPkgId);

  const renderAppBody = (appId: AppId) => {
    switch (appId) {
      case 'vm':
        return (
          <VmApp
            systemState={systemState}
            onUpdateState={onUpdateState}
            onOpenApp={openApp}
            onEnterLiveVmDesktop={goHome}
          />
        );
      case 'localai':
        return (
          <LocalAiApp
            systemState={systemState}
            onRunInTerminal={handleRunInTerminal}
            onAddShortcut={addShortcut}
            onRemoveShortcut={removeShortcut}
          />
        );
      case 'firefox':
        return <FirefoxApp />;
      case 'playstore':
        return (
          <PlayStoreApp
            onOpenApp={openApp}
            onRunInTerminal={handleRunInTerminal}
            onAddShortcut={addShortcut}
          />
        );
      case 'apk':
        return (
          <ApkBridgeApp
            fsRoot={fsRoot}
            installedApks={installedApks}
            onInstallApk={(apk) => {
              setInstalledApks((prev) => [apk, ...prev]);
              const isWine = apk.runtime.includes('Wine');
              const cleanName = apk.name
                .replace(/\.(apk|exe|msi)$/i, '')
                .replace(/[-_]+/g, ' ')
                .trim();
              addShortcut({
                id: `apk-${apk.id}`,
                name: cleanName.slice(0, 12) || apk.name.slice(0, 12),
                kind: isWine ? 'wine' : 'apk',
                accentColor: isWine ? '#7c3aed' : '#0d9488',
                subtitle: `${apk.runtime} · ${apk.sizeLabel}`,
                command: isWine
                  ? `linos-wine-run ${apk.name}`
                  : `linos-apk-install /sdcard/Download/${apk.name}`,
              });
            }}
            onRunInTerminal={handleRunInTerminal}
            selectedApkPath={selectedApkPath}
          />
        );
      case 'terminal':
        return (
          <TerminalApp
            fsRoot={fsRoot}
            setFsRoot={setFsRoot}
            packages={packages}
            onTogglePackage={handleTogglePackageWithShortcut}
            systemState={systemState}
            onUpdateState={onUpdateState}
            pendingCommand={pendingTerminalCmd}
            onConsumePendingCommand={() => setPendingTerminalCmd(null)}
            onCloseApp={goHome}
          />
        );
      case 'files':
        return (
          <FilesApp
            fsRoot={fsRoot}
            setFsRoot={setFsRoot}
            username={systemState.username}
            onOpenInEditor={handleOpenInEditor}
            onOpenApk={handleOpenApk}
          />
        );
      case 'packages':
        return (
          <PackagesApp
            packages={packages}
            distro={systemState.distro}
            installingPkgId={installingPkgId}
            onTogglePackage={handleTogglePackageWithShortcut}
          />
        );
      case 'editor':
        return (
          <EditorApp
            fsRoot={fsRoot}
            setFsRoot={setFsRoot}
            username={systemState.username}
            initialFilePath={editorTargetPath}
            onRunInTerminal={handleRunInTerminal}
          />
        );
      case 'monitor':
        return (
          <MonitorApp
            systemState={systemState}
            onToggleSsh={() => onUpdateState({ sshEnabled: !systemState.sshEnabled })}
            onToggleWayland={() => onUpdateState({ waylandDisplay: !systemState.waylandDisplay })}
            onUpdateState={onUpdateState}
            onRunInTerminal={handleRunInTerminal}
          />
        );
      case 'installer':
        return <InstallerApp systemState={systemState} onUpdateState={onUpdateState} />;
      case 'docs':
        return (
          <DocsApp
            onOpenTouchpad={() => setTouchpadOpen(true)}
            onOpenTerminal={() => openApp('terminal')}
          />
        );
      case 'settings':
        return (
          <SettingsApp
            systemState={systemState}
            onUpdateState={onUpdateState}
            onResetOs={handleResetAll}
            onOpenTouchpad={() => setTouchpadOpen(true)}
            onOpenApp={openApp}
            autoRotate={autoRotate}
            isLandscape={isLandscape}
            onToggleAutoRotate={() => setAutoRotate((v) => !v)}
            onToggleLandscape={() => setIsLandscape((v) => !v)}
            gboardSettings={gboardSettings}
            onUpdateGboardSettings={updateGboardSettings}
            onOpenKeyboard={() => setKeyboardOpen(true)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`relative mx-auto flex flex-col overflow-hidden select-none transition-all duration-300 os-spring ${
        isLandscape
          ? 'h-[100dvh] w-full lg:h-[430px] lg:w-[820px] lg:rounded-[40px] lg:border-[8px] lg:border-zinc-800 lg:shadow-2xl'
          : isFullscreen
            ? 'h-[100dvh] w-full max-w-[440px] lg:max-w-[420px] lg:h-[820px] lg:rounded-[48px] lg:border-[8px] lg:border-zinc-800 lg:shadow-2xl'
            : 'h-[100dvh] w-full lg:h-[780px] lg:w-[390px] lg:rounded-[48px] lg:border-[8px] lg:border-zinc-800 lg:shadow-2xl'
      }`}
      ref={screenRef}
    >
      {/* Wallpaper Backdrop */}
      <img
        src={wallpaper.src}
        alt={wallpaper.name}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          systemState.activeApp ? 'bg-black/25 backdrop-blur-sm' : 'bg-black/15'
        }`}
      />

      {/* Brightness Dimming Layer */}
      <div
        className="pointer-events-none absolute inset-0 z-50 bg-black transition-opacity duration-150"
        style={{ opacity: Math.max(0, (100 - systemState.brightness) / 140) }}
      />

      {/* Status Bar + Dynamic Island Pill */}
      <div className="pt-safe relative z-30 flex items-center justify-between px-5 pt-2.5 pb-1.5 text-white">
        <span className="w-12 text-xs font-semibold tabular-nums drop-shadow-xs">{timeStr}</span>

        {/* Dynamic Activity Pill */}
        <button
          type="button"
          onClick={() => {
            if (systemState.activeApp) {
              setAppSwitcherOpen((v) => !v);
            } else {
              setTouchpadOpen((v) => !v);
            }
          }}
          className="flex h-7 min-w-[116px] max-w-[175px] items-center justify-center gap-1.5 rounded-full bg-black/90 px-3 text-[11px] font-medium text-white shadow-md transition-all active:scale-95"
        >
          {activePkgInstalling ? (
            <>
              <Download className="h-3 w-3 text-sky-400" />
              <span className="truncate">{activePkgInstalling.name} 설치 중</span>
            </>
          ) : touchpadOpen ? (
            <>
              <MousePointer2 className="h-3 w-3 text-sky-400" />
              <span className="truncate font-mono text-[10px]">트랙패드 활성</span>
            </>
          ) : systemState.sshEnabled ? (
            <>
              <TerminalIcon className="h-3 w-3 text-emerald-400" />
              <span className="truncate font-mono text-[10px]">SSH :8022</span>
            </>
          ) : (
            <span className="truncate text-[10.5px] text-zinc-300">
              {DISTRO_LABELS[systemState.distro].prootAlias} · arm64
            </span>
          )}
        </button>

        {/* Right Status Trigger -> Control Center */}
        <button
          type="button"
          onClick={() => setControlCenterOpen((v) => !v)}
          className="flex min-h-[32px] items-center justify-end gap-1.5 rounded-full px-1.5 text-xs hover:bg-white/10"
          aria-label="제어 센터 열기"
        >
          {systemState.wifiEnabled && <Wifi className="h-3.5 w-3.5" />}
          <span className="text-[11px] font-semibold tabular-nums">92%</span>
          <BatteryCharging className="h-4 w-4" />
        </button>
      </div>

      {/* Main Viewport Area */}
      <div className="relative z-10 flex-1 overflow-hidden">
        {/* LOCK SCREEN */}
        {systemState.isLocked ? (
          <div
            onClick={() => onUpdateState({ isLocked: false })}
            className="flex h-full cursor-pointer flex-col items-center justify-between px-6 pt-12 pb-10 text-white"
          >
            <div className="text-center">
              <div className="text-sm font-medium text-white/85">{dateStr}</div>
              <div className="mt-1 text-6xl font-semibold tracking-tight tabular-nums drop-shadow-sm">
                {timeStr}
              </div>
              <div className="mt-3 text-xs text-white/80">
                LinOS Mobile · {DISTRO_LABELS[systemState.distro].name}
              </div>
            </div>

            <div className="w-full space-y-2.5">
              <div className="rounded-2xl bg-black/35 p-3.5 text-left backdrop-blur-xl border border-white/15">
                <div className="text-xs font-semibold">안드로이드 PRoot/Wayland 준비 완료</div>
                <div className="mt-0.5 text-[11px] text-white/75">
                  화면을 탭하거나 위로 스와이프하여 잠금을 해제하세요
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openApp('terminal');
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xl border border-white/15"
                  aria-label="터미널 바로 실행"
                >
                  <TerminalIcon className="h-4.5 w-4.5" />
                </button>
                <span className="text-[11px] font-medium text-white/80">위로 스와이프하여 열기</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openApp('installer');
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xl border border-white/15"
                  aria-label="안드로이드 설치 열기"
                >
                  <Smartphone className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          </div>
        ) : systemState.activeApp ? (
          /* ACTIVE APP CONTAINER */
          <div className="flex h-full w-full flex-col overflow-hidden rounded-t-2xl bg-stone-50 shadow-2xl transition-all duration-200 os-spring dark:bg-zinc-950">
            <div className="flex h-6 shrink-0 items-center justify-between border-b border-slate-200/70 bg-stone-100/90 px-2.5 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="truncate text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                {APPS.find((a) => a.id === systemState.activeApp)?.name}
              </span>
              <button
                type="button"
                onClick={() => setIsLandscape((v) => !v)}
                className="inline-flex h-5 items-center justify-center rounded px-1.5 text-slate-600 hover:bg-slate-200/80 dark:text-zinc-300 dark:hover:bg-zinc-800"
                title="가로/세로 회전"
                aria-label="가로/세로 회전"
              >
                <RotateCw className="h-2.5 w-2.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              {renderAppBody(systemState.activeApp)}
            </div>
          </div>
        ) : (
          /* IPHONE-STYLE MINIMALIST HOME SCREEN */
          <div
            onPointerDown={onHomePointerDown}
            onPointerUp={onHomePointerUp}
            className="flex h-full flex-col justify-between px-4 pt-3 pb-3"
          >
            {/* Swipeable Auto-Paginated 4x6 (or 6x4 landscape) Icon Pages */}
            <div className="flex-1 overflow-hidden">
              <div
                className="flex h-full transition-transform duration-300 os-spring"
                style={{
                  width: `${totalPages * 100}%`,
                  transform: `translateX(-${(homePage * 100) / totalPages}%)`,
                }}
              >
                {homePages.map((pageItems, pageIdx) => (
                  <div
                    key={pageIdx}
                    style={{ width: `${100 / totalPages}%` }}
                    className="h-full shrink-0 px-0.5"
                  >
                    <div
                      className={`grid h-full gap-x-2 gap-y-1.5 content-start ${
                        isLandscape ? 'grid-cols-6 grid-rows-4' : 'grid-cols-4 grid-rows-6'
                      }`}
                    >
                      {pageItems.map((item) => {
                        if (item.kind === 'builtin') {
                          const { app } = item;
                          const Icon = app.icon;
                          const packStyle = getIconPackClasses(iconPack, app.gradient);
                          return (
                            <button
                              key={`app-${app.id}`}
                              type="button"
                              onClick={() => openApp(app.id)}
                              className="group flex flex-col items-center justify-center gap-1 focus:outline-none"
                            >
                              <div
                                className={`flex h-[52px] w-[52px] items-center justify-center ${iconShapeClass} ${packStyle.container} ${packStyle.icon} transition-all duration-150 group-active:scale-90`}
                              >
                                <Icon className="h-5.5 w-5.5" />
                              </div>
                              <span className="max-w-[68px] truncate text-[10.5px] font-medium text-white drop-shadow-xs">
                                {app.name}
                              </span>
                            </button>
                          );
                        }

                        const { shortcut: sc } = item;
                        const scStyle = getShortcutPackStyle(iconPack, sc.accentColor);
                        const initials = sc.name.replace(/\s+/g, '').slice(0, 2).toUpperCase();
                        return (
                          <button
                            key={`sc-${sc.id}`}
                            type="button"
                            onClick={() => setActiveShortcut(sc)}
                            className="group flex flex-col items-center justify-center gap-1 focus:outline-none"
                          >
                            <div
                              style={scStyle.style}
                              className={`flex h-[52px] w-[52px] items-center justify-center ${iconShapeClass} ${scStyle.className} ${scStyle.textClass} text-sm font-bold tracking-tight transition-all duration-150 group-active:scale-90`}
                            >
                              {initials}
                            </div>
                            <span className="max-w-[68px] truncate text-[10.5px] font-medium text-white drop-shadow-xs">
                              {sc.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Page Indicator + Spotlight Search Trigger */}
            <div className="mb-2.5 flex flex-col items-center gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                {homePages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setHomePage(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      homePage === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/45'
                    }`}
                    aria-label={`${idx + 1}페이지로 이동`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSpotlightOpen(true)}
                className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/30 px-3.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-xl"
              >
                <Search className="h-3 w-3" />
                <span>검색</span>
              </button>
            </div>

            {/* iOS-Style Frosted Dock */}
            <div className="flex items-center justify-between rounded-[26px] border border-white/20 bg-white/20 px-3 py-2.5 backdrop-blur-2xl">
              {DOCK_APPS.map((appId) => {
                const app = APPS.find((a) => a.id === appId)!;
                const Icon = app.icon;
                const packStyle = getIconPackClasses(iconPack, app.gradient);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => openApp(app.id)}
                    className={`group flex h-13 w-13 items-center justify-center ${iconShapeClass} focus:outline-none`}
                    aria-label={app.name}
                    title={app.name}
                  >
                    <div
                      className={`flex h-12 w-12 items-center justify-center ${iconShapeClass} ${packStyle.container} ${packStyle.icon} transition-all duration-150 group-active:scale-90`}
                    >
                      <Icon className="h-5.5 w-5.5" />
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setTouchpadOpen((v) => !v)}
                className={`flex h-12 w-12 items-center justify-center ${iconShapeClass} border transition-all active:scale-90 ${
                  touchpadOpen
                    ? 'border-sky-300 bg-blue-600 text-white'
                    : 'border-white/25 bg-black/45 text-white'
                }`}
                aria-label="터치패드 및 가상 단축키"
                title="터치패드 & 단축키"
              >
                <MousePointer2 className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* SPOTLIGHT SEARCH OVERLAY */}
        {spotlightOpen && (
          <div className="absolute inset-0 z-30 flex flex-col bg-black/65 p-4 backdrop-blur-2xl text-white">
            <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2.5">
              <Search className="h-4 w-4 text-white/70" />
              <input
                type="text"
                value={spotlightQuery}
                onChange={(e) => setSpotlightQuery(e.target.value)}
                placeholder="앱, 명령어 검색..."
                className="w-full bg-transparent text-sm text-white placeholder:text-white/55 focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setSpotlightOpen(false);
                  setSpotlightQuery('');
                }}
                className="text-xs font-medium text-white/80 whitespace-nowrap"
              >
                취소
              </button>
            </div>

            <div className="os-scroll mt-4 flex-1 space-y-4 overflow-y-auto">
              <div>
                <div className="mb-2 text-[11px] font-semibold text-white/60">애플리케이션</div>
                <div className="grid grid-cols-4 gap-3">
                  {spotlightResults.matchedApps.map((app) => {
                    const Icon = app.icon;
                    const packStyle = getIconPackClasses(iconPack, app.gradient);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => openApp(app.id)}
                        className="flex flex-col items-center gap-1"
                      >
                        <div className={`flex h-12 w-12 items-center justify-center ${iconShapeClass} ${packStyle.container} ${packStyle.icon}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="truncate max-w-[60px] text-[11px]">{app.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {spotlightResults.matchedShortcuts.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-semibold text-white/60">설치된 앱 &amp; APK</div>
                  <div className="grid grid-cols-4 gap-3">
                    {spotlightResults.matchedShortcuts.map((sc) => {
                      const scStyle = getShortcutPackStyle(iconPack, sc.accentColor);
                      const initials = sc.name.replace(/\s+/g, '').slice(0, 2).toUpperCase();
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setSpotlightOpen(false);
                            setActiveShortcut(sc);
                          }}
                          className="flex flex-col items-center gap-1"
                        >
                          <div
                            style={scStyle.style}
                            className={`flex h-12 w-12 items-center justify-center ${iconShapeClass} ${scStyle.className} ${scStyle.textClass} text-xs font-bold`}
                          >
                            {initials}
                          </div>
                          <span className="truncate max-w-[60px] text-[11px]">{sc.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-2 text-[11px] font-semibold text-white/60">터미널 빠른 실행</div>
                <div className="space-y-1.5">
                  {spotlightResults.commands.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => {
                        setSpotlightOpen(false);
                        handleRunInTerminal(cmd);
                      }}
                      className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2.5 font-mono text-xs hover:bg-white/20"
                    >
                      <span>$ {cmd}</span>
                      <span className="font-sans text-[11px] text-white/60">터미널에서 실행</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CONTROL CENTER OVERLAY */}
        {controlCenterOpen && (
          <div
            className="absolute inset-0 z-30 flex flex-col justify-between bg-black/55 p-4 text-white backdrop-blur-2xl"
            onClick={() => setControlCenterOpen(false)}
          >
            <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white/80">제어 센터</span>
                <button
                  type="button"
                  onClick={() => setControlCenterOpen(false)}
                  className="rounded-full bg-white/15 p-1.5"
                  aria-label="제어 센터 닫기"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* 2x2 Connectivity & Service Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateState({ wifiEnabled: !systemState.wifiEnabled })}
                  className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl p-3 text-left transition-colors ${
                    systemState.wifiEnabled ? 'bg-blue-600 text-white' : 'bg-white/15 text-white/80'
                  }`}
                >
                  <Wifi className="h-4.5 w-4.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold">Wi-Fi</div>
                    <div className="text-[10px] opacity-80">{systemState.wifiEnabled ? '연결됨' : '꺼짐'}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateState({ sshEnabled: !systemState.sshEnabled })}
                  className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl p-3 text-left transition-colors ${
                    systemState.sshEnabled ? 'bg-emerald-600 text-white' : 'bg-white/15 text-white/80'
                  }`}
                >
                  <TerminalIcon className="h-4.5 w-4.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold">SSH :8022</div>
                    <div className="text-[10px] opacity-80">{systemState.sshEnabled ? '실행 중' : '중지됨'}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateState({ darkMode: !systemState.darkMode })}
                  className="flex min-h-[54px] items-center gap-2.5 rounded-2xl bg-white/15 p-3 text-left"
                >
                  {systemState.darkMode ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
                  <div>
                    <div className="text-xs font-semibold">화면 모드</div>
                    <div className="text-[10px] opacity-80">{systemState.darkMode ? '다크' : '라이트'}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setControlCenterOpen(false);
                    setTouchpadOpen((v) => !v);
                  }}
                  className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl p-3 text-left ${
                    touchpadOpen ? 'bg-sky-600 text-white' : 'bg-white/15 text-white'
                  }`}
                >
                  <MousePointer2 className="h-4.5 w-4.5" />
                  <div>
                    <div className="text-xs font-semibold">터치패드</div>
                    <div className="text-[10px] opacity-80">{touchpadOpen ? '표시 중' : '열기'}</div>
                  </div>
                </button>
              </div>

              {/* Sliders */}
              <div className="space-y-3 rounded-2xl bg-white/15 p-3.5">
                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span>화면 밝기</span>
                    <span className="tabular-nums">{systemState.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={100}
                    value={systemState.brightness}
                    onChange={(e) => onUpdateState({ brightness: Number(e.target.value) })}
                    className="w-full accent-white"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span>오디오 (PulseAudio)</span>
                    <span className="tabular-nums">{systemState.volume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={systemState.volume}
                    onChange={(e) => onUpdateState({ volume: Number(e.target.value) })}
                    className="w-full accent-white"
                  />
                </label>
              </div>

              {/* Quick System Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-2xl text-xs font-medium ${
                    autoRotate ? 'bg-blue-600 text-white' : 'bg-white/15 text-white/80'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>자동 회전 {autoRotate ? '켜짐' : '꺼짐'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsLandscape((v) => !v);
                    setControlCenterOpen(false);
                  }}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-2xl bg-white/15 text-xs font-medium"
                >
                  <Smartphone className={`h-3.5 w-3.5 ${isLandscape ? '' : 'rotate-90'}`} />
                  <span>{isLandscape ? '세로 모드' : '가로 모드'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setControlCenterOpen(false);
                    setFloatingPickerMode(true);
                    setAppSwitcherOpen(true);
                  }}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-2xl bg-white/15 text-xs font-medium"
                >
                  <PictureInPicture2 className="h-3.5 w-3.5" />
                  <span>플로팅 창 선택</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setControlCenterOpen(false);
                    setFloatingPickerMode(false);
                    setAppSwitcherOpen(true);
                  }}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 rounded-2xl bg-white/15 text-xs font-medium"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>실행 중인 앱</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setControlCenterOpen(false);
                  onUpdateState({ isLocked: true });
                }}
                className="min-h-[40px] flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white/15 text-xs font-medium"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>화면 잠금</span>
              </button>
            </div>
          </div>
        )}

        {/* XIAOMI-STYLE RUNNING APPS SWITCHER (POPUP ONLY FROM HERE) */}
        {appSwitcherOpen && (
          <div className="absolute inset-0 z-30 flex flex-col bg-black/75 p-4 text-white backdrop-blur-2xl">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">실행 중인 앱</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFloatingPickerMode((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    floatingPickerMode
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/15 text-white/90 hover:bg-white/25'
                  }`}
                >
                  <PictureInPicture2 className="h-3 w-3" />
                  <span>플로팅 창</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFloatingPickerMode(false);
                    setAppSwitcherOpen(false);
                  }}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/85 hover:bg-white/20"
                >
                  닫기
                </button>
              </div>
            </div>

            {floatingPickerMode && (
              <div className="mb-2.5 rounded-xl border border-blue-400/35 bg-blue-600/20 px-3 py-2 text-[11px] text-blue-100">
                팝업 창으로 띄울 실행 중인 앱을 아래에서 직접 선택하세요.
              </div>
            )}

            {systemState.recentApps.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center text-xs text-white/60">
                <span>최근 실행한 앱이 없습니다</span>
                <span className="text-[11px] text-white/45">
                  앱을 먼저 열면 여기에서 플로팅 창으로 선택할 수 있습니다
                </span>
              </div>
            ) : (
              <div className="os-scroll flex-1 space-y-2.5 overflow-y-auto">
                {systemState.recentApps.map((appId) => {
                  const meta = APPS.find((a) => a.id === appId)!;
                  const Icon = meta.icon;
                  const packStyle = getIconPackClasses(iconPack, meta.gradient);
                  const isPopupHere = popupApp === appId;
                  return (
                    <div
                      key={appId}
                      className={`flex items-center justify-between rounded-2xl border p-3 transition-colors ${
                        floatingPickerMode
                          ? 'border-blue-400/45 bg-blue-950/35'
                          : 'border-white/15 bg-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          floatingPickerMode ? openAsPopup(appId) : openApp(appId)
                        }
                        className="flex flex-1 items-center gap-3 text-left"
                      >
                        <div className={`flex h-10 w-10 items-center justify-center ${iconShapeClass} ${packStyle.container} ${packStyle.icon}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">{meta.name}</div>
                          <div className="text-[11px] text-white/65">
                            {floatingPickerMode
                              ? '탭하여 플로팅 창으로 열기'
                              : isPopupHere
                                ? '플로팅 창 실행 중 · 탭하여 전체 전환'
                                : '탭하여 전환'}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (isPopupHere) {
                              setPopupApp(null);
                              setPopupMinimized(false);
                              showToast(`${meta.name} 플로팅 창 닫힘`);
                            } else {
                              openAsPopup(appId);
                            }
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                            isPopupHere
                              ? 'bg-blue-600 text-white'
                              : 'bg-white/15 text-white hover:bg-white/25'
                          }`}
                          title={isPopupHere ? '플로팅 창 닫기' : '플로팅 창으로 띄우기'}
                        >
                          <PictureInPicture2 className="h-3 w-3" />
                          <span>{isPopupHere ? '켜짐' : '팝업'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (popupApp === appId) {
                              setPopupApp(null);
                              setPopupMinimized(false);
                            }
                            onUpdateState({
                              recentApps: systemState.recentApps.filter((a) => a !== appId),
                              activeApp: systemState.activeApp === appId ? null : systemState.activeApp,
                            });
                          }}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                          aria-label={`${meta.name} 종료`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* INSTALLED APP / APK LAUNCH & MANAGE SHEET */}
        {activeShortcut && (
          <div
            className="absolute inset-0 z-40 flex items-end bg-black/55 p-3 backdrop-blur-md"
            onClick={() => setActiveShortcut(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-3xl border border-white/20 bg-zinc-900/95 p-4 text-white shadow-2xl"
            >
              <div className="flex items-center gap-3">
                {(() => {
                  const scStyle = getShortcutPackStyle(iconPack, activeShortcut.accentColor);
                  const initials = activeShortcut.name.replace(/\s+/g, '').slice(0, 2).toUpperCase();
                  return (
                    <div
                      style={scStyle.style}
                      className={`flex h-13 w-13 shrink-0 items-center justify-center ${iconShapeClass} ${scStyle.className} ${scStyle.textClass} text-base font-bold`}
                    >
                      {initials}
                    </div>
                  );
                })()}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-bold">{activeShortcut.name}</div>
                  <div className="text-xs text-zinc-400">
                    {SHORTCUT_KIND_LABEL[activeShortcut.kind]}
                    {activeShortcut.subtitle ? ` · ${activeShortcut.subtitle}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveShortcut(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-zinc-300"
                  aria-label="닫기"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {activeShortcut.command && (
                <div className="mt-3 rounded-xl bg-black/50 px-3 py-2 font-mono text-[11px] text-emerald-300 break-all">
                  $ {activeShortcut.command}
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleLaunchShortcut(activeShortcut)}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-2xl bg-blue-600 px-3 text-xs font-semibold text-white active:scale-95 transition-transform"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>앱 실행</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const name = activeShortcut.name;
                    removeShortcut(activeShortcut.id);
                    showToast(`홈 화면에서 아이콘 제거됨: ${name}`);
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-2xl bg-white/10 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 active:scale-95 transition-transform"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>아이콘 제거</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TOUCHPAD EMULATION & VIRTUAL SHORTCUTS OVERLAY */}
      {touchpadOpen && (
        <TouchInputDeck
          cursorPos={cursorPos}
          setCursorPos={setCursorPos}
          onVirtualClick={handleVirtualClick}
          onVirtualScroll={handleVirtualScroll}
          onShortcutAction={handleShortcutAction}
          onClose={() => setTouchpadOpen(false)}
        />
      )}

      {/* VIRTUAL LINUX CURSOR */}
      {touchpadOpen && (
        <div
          className="pointer-events-none absolute z-50 -translate-x-1 -translate-y-1 transition-transform duration-75"
          style={{ left: `${cursorPos.x}%`, top: `${cursorPos.y}%` }}
        >
          <div className="relative">
            <svg width="20" height="20" viewBox="0 0 24 24" className="drop-shadow-md">
              <path
                d="M4 3L20 12L12.5 14L9.5 21L4 3Z"
                fill="#ffffff"
                stroke="#09090b"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
            {clickRipple && (
              <span
                className={`absolute -top-2 -left-2 h-6 w-6 rounded-full border-2 ${
                  clickRipple === 'right' ? 'border-amber-400' : 'border-sky-400'
                }`}
              />
            )}
          </div>
        </div>
      )}

      {/* SAMSUNG POP-UP / XIAOMI FLOATING WINDOW */}
      {popupApp && !systemState.isLocked && (() => {
        const meta = APPS.find((a) => a.id === popupApp);
        if (!meta) return null;
        const PopupIcon = meta.icon;
        const packStyle = getIconPackClasses(iconPack, meta.gradient);

        if (popupMinimized) {
          return (
            <button
              type="button"
              onPointerDown={onPopupDragStart}
              onPointerMove={onPopupDragMove}
              onPointerUp={onPopupDragEnd}
              onClick={() => setPopupMinimized(false)}
              style={{ left: `${popupPos.x}px`, top: `${popupPos.y}px` }}
              className={`absolute z-40 flex h-12 w-12 cursor-grab touch-none items-center justify-center rounded-full shadow-2xl ring-2 ring-white/80 active:cursor-grabbing ${packStyle.container} ${packStyle.icon}`}
              title={`${meta.name} 팝업 복원`}
              aria-label={`${meta.name} 팝업 복원`}
            >
              <PopupIcon className="h-5 w-5" />
            </button>
          );
        }

        const widthClass = isLandscape
          ? popupSize === 'md'
            ? 'w-[420px] h-[300px]'
            : 'w-[300px] h-[250px]'
          : popupSize === 'md'
            ? 'w-[325px] h-[440px]'
            : 'w-[255px] h-[335px]';

        return (
          <div
            style={{ left: `${popupPos.x}px`, top: `${popupPos.y}px` }}
            className={`absolute z-40 flex flex-col overflow-hidden rounded-2xl border border-slate-300/80 bg-white shadow-2xl ring-1 ring-black/15 dark:border-zinc-700 dark:bg-zinc-950 ${widthClass}`}
          >
            <div
              onPointerDown={onPopupDragStart}
              onPointerMove={onPopupDragMove}
              onPointerUp={onPopupDragEnd}
              className="flex h-8 shrink-0 cursor-grab touch-none items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/95 px-2.5 text-slate-800 active:cursor-grabbing dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <PopupIcon className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                <span className="truncate text-[11px] font-semibold">{meta.name}</span>
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setPopupSize((s) => (s === 'sm' ? 'md' : 'sm'))}
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium hover:bg-slate-200 dark:hover:bg-zinc-800"
                  title="창 크기 전환"
                >
                  {popupSize === 'sm' ? '크게' : '작게'}
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setPopupMinimized(true)}
                  className="rounded p-1 hover:bg-slate-200 dark:hover:bg-zinc-800"
                  aria-label="버블로 접기"
                  title="버블로 접기"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    const target = popupApp;
                    setPopupApp(null);
                    setPopupMinimized(false);
                    openApp(target);
                  }}
                  className="rounded p-1 hover:bg-slate-200 dark:hover:bg-zinc-800"
                  aria-label="전체 화면으로 확대"
                  title="전체 화면으로 확대"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setPopupApp(null);
                    setPopupMinimized(false);
                  }}
                  className="rounded p-1 text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/60"
                  aria-label="팝업 닫기"
                  title="팝업 닫기"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{renderAppBody(popupApp)}</div>
          </div>
        );
      })()}

      {/* Subtle Toast Notice */}
      {toastMsg && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-50 -translate-x-1/2 rounded-full bg-zinc-900/90 px-3.5 py-1.5 text-[11px] font-medium text-white shadow-lg backdrop-blur-md">
          {toastMsg}
        </div>
      )}

      {/* MODDED GBOARD KEYBOARD (Number-first default + Unlimited clipboard) */}
      {keyboardOpen && !systemState.isLocked && (
        <div className="relative z-40 shrink-0">
          <GboardKeyboard
            settings={gboardSettings}
            onUpdateSettings={updateGboardSettings}
            onInsertText={handleKeyboardInsert}
            onBackspace={handleKeyboardBackspace}
            onEnter={handleKeyboardEnter}
            onClose={() => setKeyboardOpen(false)}
            isLandscape={isLandscape}
            darkMode={systemState.darkMode}
            onNotify={showToast}
          />
        </div>
      )}

      {/* BOTTOM GESTURE HOME INDICATOR + QUICK APP CONTROLS */}
      <div className="pb-safe relative z-30 flex items-center justify-between gap-1 bg-black/35 px-3 pt-1.5 pb-2 backdrop-blur-xl">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTouchpadOpen((v) => !v)}
            className={`flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium transition-colors ${
              touchpadOpen ? 'bg-blue-600 text-white' : 'text-white/75 hover:bg-white/10'
            }`}
            title="터치패드 & 단축키"
          >
            <MousePointer2 className="h-3 w-3" />
            <span>패드</span>
          </button>
          <button
            type="button"
            onClick={() => setKeyboardOpen((v) => !v)}
            className={`flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium transition-colors ${
              keyboardOpen ? 'bg-blue-600 text-white' : 'text-white/75 hover:bg-white/10'
            }`}
            title="Gboard 개조 키보드 (숫자 행 고정 · 무제한 클립보드)"
            aria-label="Gboard 키보드 토글"
          >
            <Keyboard className="h-3 w-3" />
            <span>G</span>
          </button>
        </div>

        {/* Swipeable Home Indicator */}
        <div
          onPointerDown={onGesturePointerDown}
          onPointerUp={onGesturePointerUp}
          className="flex h-7 flex-1 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
          title="위로 스와이프: 홈 / 좌우 스와이프: 최근 앱 전환"
        >
          <div className="h-1.5 w-24 rounded-full bg-white/85 shadow-xs" />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setFloatingPickerMode(false);
              setAppSwitcherOpen((v) => !v);
            }}
            className={`flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium transition-colors ${
              appSwitcherOpen ? 'bg-blue-600 text-white' : 'text-white/75 hover:bg-white/10'
            }`}
            title="실행 중인 앱 / 플로팅 창 선택"
          >
            <Layers className="h-3 w-3" />
            <span>앱</span>
          </button>
          <button
            type="button"
            onClick={() => setControlCenterOpen((v) => !v)}
            className="flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium text-white/75 hover:bg-white/10"
            title="제어 센터"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>제어</span>
          </button>
        </div>
      </div>
    </div>
  );
};
