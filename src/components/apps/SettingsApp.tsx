import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  BatteryCharging,
  Bell,
  Bluetooth,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FolderOpen,
  Globe,
  HardDrive,
  Infinity as InfinityIcon,
  Info,
  Keyboard,
  Lock,
  Moon,
  Palette,
  Plane,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Smartphone,
  Sun,
  Terminal,
  Trash2,
  Usb,
  Volume2,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { DISTRO_LABELS } from '../../data/installerScripts';
import { WALLPAPERS } from '../../data/packages';
import {
  DEFAULT_GBOARD_SETTINGS,
  formatClipAge,
  GboardModSettings,
  getKeyboardLabel,
  KeyboardEngineId,
} from '../../types/keyboard';
import { AppId, DistroId, SystemState } from '../../types/os';
import { getIconPackClasses, getIconShapeClass, ICON_PACKS, ICON_SHAPES } from '../../utils/iconTheme';
import {
  calculateUnifiedMemoryPlan,
  MAX_UNIFIED_VRAM_GB,
  PHYSICAL_RAM_OPTIONS,
  UNIFIED_VRAM_PRESETS,
} from '../../utils/vramPool';

interface SettingsAppProps {
  systemState: SystemState;
  onUpdateState: (patch: Partial<SystemState>) => void;
  onResetOs: () => void;
  onOpenTouchpad?: () => void;
  onOpenApp?: (id: AppId) => void;
  autoRotate?: boolean;
  isLandscape?: boolean;
  onToggleAutoRotate?: () => void;
  onToggleLandscape?: () => void;
  gboardSettings?: GboardModSettings;
  onUpdateGboardSettings?: (patch: Partial<GboardModSettings>) => void;
  onOpenKeyboard?: () => void;
}

type SettingsPage =
  | 'root'
  | 'network'
  | 'devices'
  | 'display'
  | 'wallpaper'
  | 'sound'
  | 'notifications'
  | 'apps'
  | 'battery'
  | 'storage'
  | 'security'
  | 'accessibility'
  | 'system'
  | 'keyboard'
  | 'developer'
  | 'about';

interface BluetoothDevice {
  id: string;
  name: string;
  kind: string;
  connected: boolean;
}

interface AndroidExtraSettings {
  deviceName: string;
  mobileData: boolean;
  dataSaver: boolean;
  airplaneMode: boolean;
  hotspot: boolean;
  hotspotBand: '2.4GHz' | '5GHz';
  vpnEnabled: boolean;
  privateDns: 'auto' | 'adguard' | 'cloudflare' | 'custom' | 'off';
  customDnsHost: string;
  selectedWifi: string;
  bluetoothEnabled: boolean;
  btDevices: BluetoothDevice[];
  nfcEnabled: boolean;
  screenCast: boolean;
  usbMode: 'mtp' | 'ptp' | 'adb' | 'tether' | 'charge';
  quickShare: boolean;
  autoBrightness: boolean;
  nightLight: boolean;
  nightLightStrength: number;
  screenTimeout: '30s' | '1m' | '2m' | '5m' | '10m';
  refreshRate: 60 | 90 | 120;
  autoRotate: boolean;
  alwaysOnDisplay: boolean;
  fontScale: 'small' | 'default' | 'large' | 'xlarge';
  displayZoom: 'compact' | 'default' | 'large';
  themedIcons: boolean;
  soundMode: 'sound' | 'vibrate' | 'mute';
  ringVolume: number;
  notifVolume: number;
  alarmVolume: number;
  callVolume: number;
  dndEnabled: boolean;
  hapticsEnabled: boolean;
  touchSounds: boolean;
  keyboardSound: boolean;
  appNotifs: boolean;
  lockNotifStyle: 'show' | 'sensitive' | 'hide';
  notifBadges: boolean;
  bubbleNotifs: boolean;
  notifHistory: boolean;
  perAppNotifs: {
    firefox: boolean;
    playstore: boolean;
    termux: boolean;
    localai: boolean;
  };
  batterySaver: boolean;
  adaptiveBattery: boolean;
  chargeLimit85: boolean;
  termuxUnrestricted: boolean;
  cacheMb: number;
  unknownSources: boolean;
  biometrics: boolean;
  playProtect: boolean;
  findMyDevice: boolean;
  clipboardAlert: boolean;
  permCamera: boolean;
  permMic: boolean;
  permLocation: boolean;
  screenLockType: 'none' | 'pin' | 'pattern';
  highContrast: boolean;
  largeText: boolean;
  grayscale: boolean;
  reduceMotion: boolean;
  magnification: boolean;
  touchHoldDelay: 'short' | 'medium' | 'long';
  apkEngine: 'bridge' | 'waydroid';
  navMode: 'gesture' | 'buttons';
  language: 'ko' | 'en';
  autoTimezone: boolean;
  timezone: 'Asia/Seoul' | 'UTC' | 'America/New_York';
  devModeUnlocked: boolean;
  usbDebugging: boolean;
  wirelessDebugging: boolean;
  phantomProcessDisabled: boolean;
  gpuAccelVulkan: boolean;
  animScale: '0x' | '0.5x' | '1x';
  stayAwake: boolean;
  showRefreshRate: boolean;
}

const DEFAULT_EXTRA: AndroidExtraSettings = {
  deviceName: 'LinOS Phone',
  mobileData: true,
  dataSaver: false,
  airplaneMode: false,
  hotspot: false,
  hotspotBand: '5GHz',
  vpnEnabled: false,
  privateDns: 'auto',
  customDnsHost: 'dns.adguard-dns.com',
  selectedWifi: 'LinOS-5G',
  bluetoothEnabled: true,
  btDevices: [
    { id: 'buds', name: 'Galaxy Buds3 Pro', kind: '오디오', connected: true },
    { id: 'kb', name: 'Keychron K3 Max', kind: '키보드', connected: false },
  ],
  nfcEnabled: true,
  screenCast: false,
  usbMode: 'adb',
  quickShare: true,
  autoBrightness: true,
  nightLight: false,
  nightLightStrength: 45,
  screenTimeout: '2m',
  refreshRate: 120,
  autoRotate: true,
  alwaysOnDisplay: true,
  fontScale: 'default',
  displayZoom: 'default',
  themedIcons: false,
  soundMode: 'sound',
  ringVolume: 65,
  notifVolume: 70,
  alarmVolume: 80,
  callVolume: 75,
  dndEnabled: false,
  hapticsEnabled: true,
  touchSounds: false,
  keyboardSound: false,
  appNotifs: true,
  lockNotifStyle: 'show',
  notifBadges: true,
  bubbleNotifs: true,
  notifHistory: true,
  perAppNotifs: {
    firefox: true,
    playstore: true,
    termux: true,
    localai: true,
  },
  batterySaver: false,
  adaptiveBattery: true,
  chargeLimit85: false,
  termuxUnrestricted: true,
  cacheMb: 1240,
  unknownSources: true,
  biometrics: true,
  playProtect: true,
  findMyDevice: true,
  clipboardAlert: true,
  permCamera: true,
  permMic: true,
  permLocation: true,
  screenLockType: 'pin',
  highContrast: false,
  largeText: false,
  grayscale: false,
  reduceMotion: false,
  magnification: false,
  touchHoldDelay: 'short',
  apkEngine: 'waydroid',
  navMode: 'gesture',
  language: 'ko',
  autoTimezone: true,
  timezone: 'Asia/Seoul',
  devModeUnlocked: true,
  usbDebugging: true,
  wirelessDebugging: false,
  phantomProcessDisabled: true,
  gpuAccelVulkan: true,
  animScale: '1x',
  stayAwake: false,
  showRefreshRate: false,
};

const STORAGE_KEY = 'linos_android_settings_v2';

interface CategoryItem {
  id: SettingsPage;
  title: string;
  subtitle: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  group: 1 | 2 | 3 | 4;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  accent?: 'blue' | 'emerald' | 'amber';
  disabled?: boolean;
}> = ({ checked, onChange, label, accent = 'blue', disabled = false }) => {
  const activeBg =
    accent === 'emerald'
      ? 'bg-emerald-600'
      : accent === 'amber'
        ? 'bg-amber-500'
        : 'bg-blue-600';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-45 ${
        checked ? activeBg : 'bg-slate-300 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
};

const SettingRow: React.FC<{
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
}> = ({ title, subtitle, right, onClick, danger }) => {
  const content = (
    <div className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2.5">
      <div className="min-w-0 flex-1 text-left">
        <div
          className={`text-[13px] font-medium leading-snug ${
            danger ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-zinc-100'
          }`}
        >
          {title}
        </div>
        {subtitle && (
          <div className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-zinc-400">
            {subtitle}
          </div>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block w-full text-left transition-colors hover:bg-slate-50/80 active:bg-slate-100 dark:hover:bg-zinc-800/40 dark:active:bg-zinc-800/70"
      >
        {content}
      </button>
    );
  }
  return <div>{content}</div>;
};

const SectionGroup: React.FC<{ label?: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="mb-3">
    {label && (
      <div className="mb-1.5 px-1.5 text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
        {label}
      </div>
    )}
    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-3.5 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
      {children}
    </div>
  </div>
);

const VolumeSlider: React.FC<{
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}> = ({ label, value, disabled, onChange }) => (
  <div className="py-2.5">
    <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium">
      <span className={disabled ? 'opacity-50' : ''}>{label}</span>
      <span className="tabular-nums text-xs text-slate-500 dark:text-zinc-400">
        {disabled ? '음소거' : `${value}%`}
      </span>
    </div>
    <input
      type="range"
      min={0}
      max={100}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-2 w-full accent-blue-600 disabled:opacity-40"
      aria-label={label}
    />
  </div>
);

export const SettingsApp: React.FC<SettingsAppProps> = ({
  systemState,
  onUpdateState,
  onResetOs,
  onOpenTouchpad,
  onOpenApp,
  autoRotate,
  isLandscape,
  onToggleAutoRotate,
  onToggleLandscape,
  gboardSettings,
  onUpdateGboardSettings,
  onOpenKeyboard,
}) => {
  const kb = gboardSettings ?? DEFAULT_GBOARD_SETTINGS;
  const [kbTestText, setKbTestText] = useState('');
  const [page, setPage] = useState<SettingsPage>('root');
  const [query, setQuery] = useState('');
  const [buildTaps, setBuildTaps] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [scanningBt, setScanningBt] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [extra, setExtra] = useState<AndroidExtraSettings>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('linos_android_settings_v1');
      if (!saved) return DEFAULT_EXTRA;
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_EXTRA,
        ...parsed,
        perAppNotifs: { ...DEFAULT_EXTRA.perAppNotifs, ...(parsed.perAppNotifs ?? {}) },
        btDevices: Array.isArray(parsed.btDevices) ? parsed.btDevices : DEFAULT_EXTRA.btDevices,
      };
    } catch {
      return DEFAULT_EXTRA;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(extra));
    } catch {
      // ignore quota error
    }
  }, [extra]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const updateExtra = (patch: Partial<AndroidExtraSettings>) => {
    setExtra((prev) => ({ ...prev, ...patch }));
  };

  const showToast = (msg: string) => setToast(msg);

  const memPlan = useMemo(
    () => calculateUnifiedMemoryPlan(systemState.physicalRamGb, systemState.unifiedVramGb),
    [systemState.physicalRamGb, systemState.unifiedVramGb],
  );

  // Dynamically compute realistic storage totals from unified VRAM swap allocation + cache
  const storageStats = useMemo(() => {
    const totalGb = 512;
    const osGb = 68;
    const appsGb = 34;
    const aiSwapGb = memPlan.diskRequiredGb;
    const cacheGb = Number((extra.cacheMb / 1024).toFixed(1));
    const usedGb = Math.min(totalGb - 12, Math.round(osGb + appsGb + aiSwapGb + cacheGb));
    return {
      totalGb,
      osGb,
      appsGb,
      aiSwapGb,
      cacheGb,
      usedGb,
      freeGb: totalGb - usedGb,
      osPct: Math.round((osGb / totalGb) * 100),
      appsPct: Math.round((appsGb / totalGb) * 100),
      aiPct: Math.round((aiSwapGb / totalGb) * 100),
      cachePct: Math.max(1, Math.round((cacheGb / totalGb) * 100)),
    };
  }, [memPlan.diskRequiredGb, extra.cacheMb]);

  const effectiveRefreshRate = extra.batterySaver ? 60 : extra.refreshRate;
  const distros: DistroId[] = ['ubuntu', 'debian', 'arch', 'alpine'];

  const categories: CategoryItem[] = [
    {
      id: 'network',
      title: '네트워크 및 인터넷',
      subtitle: extra.airplaneMode
        ? systemState.wifiEnabled
          ? `비행기 모드 · Wi-Fi(${extra.selectedWifi})`
          : '비행기 모드 켜짐'
        : systemState.wifiEnabled
          ? `Wi-Fi · ${extra.selectedWifi}${extra.vpnEnabled ? ' · VPN' : ''}`
          : extra.mobileData
            ? '모바일 데이터(5G)'
            : '오프라인',
      keywords: 'wifi 와이파이 데이터 5g sim esim 데이터절약 비행기 핫스팟 테더링 vpn dns ip mac 인터넷 네트워크',
      icon: Wifi,
      badgeClass: 'bg-blue-500 text-white',
      group: 1,
    },
    {
      id: 'devices',
      title: '연결된 기기',
      subtitle: `Bluetooth ${extra.bluetoothEnabled ? '켜짐' : '꺼짐'} · NFC ${extra.nfcEnabled ? '켜짐' : '꺼짐'}`,
      keywords: 'bluetooth 블루투스 페어링 nfc usb 연결 파일전송 mtp ptp 테더링 빠른공유 미러링 smart view 기기',
      icon: Bluetooth,
      badgeClass: 'bg-emerald-500 text-white',
      group: 1,
    },
    {
      id: 'display',
      title: '디스플레이',
      subtitle: `${systemState.darkMode ? '다크' : '라이트'} · 밝기 ${systemState.brightness}% · ${effectiveRefreshRate}Hz${extra.nightLight ? ' · 야간모드' : ''}`,
      keywords: '화면 밝기 다크모드 라이트모드 블루라이트 야간모드 주사율 120hz 자동회전 글꼴 크기 aod 디스플레이',
      icon: Sun,
      badgeClass: 'bg-amber-500 text-white',
      group: 2,
    },
    {
      id: 'wallpaper',
      title: '배경화면 및 스타일',
      subtitle: `${ICON_PACKS.find((p) => p.id === systemState.iconPack)?.name ?? '아이콘 팩'} · ${ICON_SHAPES.find((s) => s.id === systemState.iconShape)?.name ?? '모양'}`,
      keywords: '배경화면 월페이퍼 아이콘팩 아이콘모양 테마아이콘 홈화면 4x6 스타일',
      icon: Palette,
      badgeClass: 'bg-violet-500 text-white',
      group: 2,
    },
    {
      id: 'sound',
      title: '소리 및 진동',
      subtitle: extra.dndEnabled
        ? '방해 금지 모드 켜짐'
        : extra.soundMode === 'mute'
          ? '무음 모드'
          : extra.soundMode === 'vibrate'
            ? '진동 모드'
            : `미디어 ${systemState.volume}% · 벨소리 ${extra.ringVolume}%`,
      keywords: '소리 볼륨 음량 미디어 벨소리 알림 알람 통화 진동 무음 햅틱 방해금지 터치소리 키보드소리',
      icon: Volume2,
      badgeClass: 'bg-sky-500 text-white',
      group: 2,
    },
    {
      id: 'notifications',
      title: '알림',
      subtitle: extra.appNotifs ? `알림 허용 · 배지 ${extra.notifBadges ? '켜짐' : '꺼짐'}` : '모든 알림 꺼짐',
      keywords: '알림 배지 잠금화면 버블 기록 notification firefox playstore termux',
      icon: Bell,
      badgeClass: 'bg-rose-500 text-white',
      group: 2,
    },
    {
      id: 'apps',
      title: '앱',
      subtitle: `기본 브라우저 Firefox · 엔진 ${extra.apkEngine === 'waydroid' ? 'Waydroid' : 'Android 브리지'}`,
      keywords: '앱 apk firefox waydroid playstore wine 기본앱 권한 특수앱 설치관리',
      icon: Smartphone,
      badgeClass: 'bg-orange-500 text-white',
      group: 3,
    },
    {
      id: 'battery',
      title: '배터리',
      subtitle: extra.batterySaver
        ? '86% · 절전 모드 · 약 18시간 남음'
        : `86% · 약 14시간 남음 · Termux ${extra.termuxUnrestricted ? '제한 없음' : '최적화됨'}`,
      keywords: '배터리 절전 충전보호 85 적응형 백그라운드 termux 제한없음 signal 9',
      icon: BatteryCharging,
      badgeClass: 'bg-teal-500 text-white',
      group: 3,
    },
    {
      id: 'storage',
      title: '저장공간 및 메모리 (AI VRAM)',
      subtitle: `VRAM ${memPlan.targetTotalGb}GB · 저장공간 ${storageStats.usedGb}GB / ${storageStats.totalGb}GB`,
      keywords: '저장공간 용량 캐시 정리 메모리 ram zram swap 스왑 vram 60gb ai llm ufs',
      icon: HardDrive,
      badgeClass: 'bg-indigo-500 text-white',
      group: 3,
    },
    {
      id: 'security',
      title: '보안 및 개인정보',
      subtitle: `잠금(${extra.screenLockType === 'none' ? '없음' : extra.screenLockType.toUpperCase()}) · 알 수 없는 앱 ${extra.unknownSources ? '허용' : '차단'}`,
      keywords: '보안 개인정보 잠금 pin 패턴 지문 생체 출처 알수없는앱 apk 권한 카메라 마이크 위치 클립보드 프로텍트 기기찾기',
      icon: Shield,
      badgeClass: 'bg-cyan-600 text-white',
      group: 4,
    },
    {
      id: 'accessibility',
      title: '접근성',
      subtitle: `큰 글씨 ${extra.largeText ? '켜짐' : '꺼짐'} · 플로팅 터치패드`,
      keywords: '접근성 큰글씨 고대비 흑백 그레이스케일 모션 확대 터치반응 터치패드 마우스',
      icon: Accessibility,
      badgeClass: 'bg-lime-600 text-white',
      group: 4,
    },
    {
      id: 'system',
      title: '시스템',
      subtitle: `${DISTRO_LABELS[systemState.distro].name} · Gboard 개조 · ${extra.timezone}`,
      keywords: '시스템 언어 키보드 gboard 숫자 클립보드 무제한 시간 시간대 제스처 내비게이션 리눅스 배포판 ubuntu debian arch alpine 사용자 호스트 ssh sdcard 초기화 개발자옵션',
      icon: Wrench,
      badgeClass: 'bg-slate-600 text-white',
      group: 4,
    },
    {
      id: 'about',
      title: '휴대전화 정보',
      subtitle: `${extra.deviceName} · Android 15 · ARM64`,
      keywords: '정보 기기명 모델 버전 커널 보안패치 ip 주소 안드로이드 빌드번호 개발자',
      icon: Info,
      badgeClass: 'bg-zinc-700 text-white',
      group: 4,
    },
  ];

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q),
    );
  }, [query, systemState, extra, memPlan, storageStats, effectiveRefreshRate]);

  const handleBuildNumberTap = () => {
    if (extra.devModeUnlocked) {
      showToast('이미 개발자 옵션이 활성화되어 있습니다.');
      return;
    }
    const next = buildTaps + 1;
    setBuildTaps(next);
    if (next >= 7) {
      updateExtra({ devModeUnlocked: true });
      setBuildTaps(0);
      showToast('개발자 옵션이 활성화되었습니다!');
    } else if (next >= 3) {
      showToast(`개발자 옵션 활성화까지 ${7 - next}단계 남았습니다.`);
    }
  };

  const handleScanBluetooth = () => {
    if (scanningBt) return;
    setScanningBt(true);
    setTimeout(() => {
      setScanningBt(false);
      if (!extra.btDevices.some((d) => d.id === 'mouse')) {
        updateExtra({
          btDevices: [
            ...extra.btDevices,
            { id: 'mouse', name: 'Logitech MX Anywhere 3S', kind: '마우스', connected: false },
          ],
        });
        showToast('주변 Bluetooth 기기 1개를 찾았습니다.');
      } else {
        showToast('새로 발견된 기기가 없습니다.');
      }
    }, 900);
  };

  const handleUsbModeChange = (mode: AndroidExtraSettings['usbMode']) => {
    if (mode === 'adb') {
      updateExtra({ usbMode: mode, usbDebugging: true });
    } else {
      updateExtra({ usbMode: mode });
    }
    showToast(
      mode === 'adb' ? 'USB 디버깅(ADB) 모드로 전환되었습니다.' : 'USB 연결 용도가 변경되었습니다.',
    );
  };

  const pageTitleMap: Record<Exclude<SettingsPage, 'root'>, string> = {
    network: '네트워크 및 인터넷',
    devices: '연결된 기기',
    display: '디스플레이',
    wallpaper: '배경화면 및 스타일',
    sound: '소리 및 진동',
    notifications: '알림',
    apps: '앱',
    battery: '배터리',
    storage: '저장공간 및 메모리',
    security: '보안 및 개인정보',
    accessibility: '접근성',
    system: '시스템',
    keyboard: '키보드 (Gboard 개조)',
    developer: '개발자 옵션',
    about: '휴대전화 정보',
  };

  const fontScaleClass =
    extra.largeText || extra.fontScale === 'xlarge'
      ? 'text-[15.5px]'
      : extra.fontScale === 'large'
        ? 'text-[14.5px]'
        : extra.fontScale === 'small'
          ? 'text-[12px]'
          : '';

  const renderSubPage = () => {
    switch (page) {
      case 'network':
        return (
          <>
            <SectionGroup label="무선 및 모바일 연결">
              <SettingRow
                title="Wi-Fi"
                subtitle={
                  systemState.wifiEnabled
                    ? `${extra.selectedWifi} · 5GHz · 866Mbps`
                    : '꺼짐'
                }
                right={
                  <ToggleSwitch
                    checked={systemState.wifiEnabled}
                    onChange={() => onUpdateState({ wifiEnabled: !systemState.wifiEnabled })}
                    label="Wi-Fi 토글"
                  />
                }
              />
              {systemState.wifiEnabled && (
                <div className="py-2">
                  <div className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    주변 네트워크
                  </div>
                  <div className="space-y-1">
                    {['LinOS-5G', 'Home-Fiber-6E', 'Termux-Lab'].map((ssid) => {
                      const active = extra.selectedWifi === ssid;
                      return (
                        <button
                          key={ssid}
                          type="button"
                          onClick={() => {
                            updateExtra({ selectedWifi: ssid });
                            showToast(`${ssid} 네트워크에 연결됨`);
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-2.5 text-xs transition-colors ${
                            active
                              ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                              : 'text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-zinc-800/50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Wifi className="h-3.5 w-3.5" />
                            {ssid}
                          </span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 px-1 text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
                    <span>IP: 192.168.0.24</span>
                    <span>보안: WPA3</span>
                    <span>MAC: 임의 지정</span>
                  </div>
                </div>
              )}
              <SettingRow
                title="SIM 및 모바일 데이터 (5G)"
                subtitle={
                  extra.airplaneMode
                    ? '비행기 모드에서는 사용할 수 없음'
                    : extra.mobileData
                      ? 'SIM 1 · 5G 우선 연결'
                      : '꺼짐'
                }
                right={
                  <ToggleSwitch
                    checked={extra.mobileData && !extra.airplaneMode}
                    disabled={extra.airplaneMode}
                    onChange={() => updateExtra({ mobileData: !extra.mobileData })}
                    label="모바일 데이터 토글"
                  />
                }
              />
              <SettingRow
                title="데이터 절약 모드"
                subtitle="백그라운드 앱의 모바일 데이터 사용 차단"
                right={
                  <ToggleSwitch
                    checked={extra.dataSaver}
                    onChange={() => updateExtra({ dataSaver: !extra.dataSaver })}
                    label="데이터 절약 모드 토글"
                  />
                }
              />
              <SettingRow
                title="비행기 모드"
                subtitle="모바일 통신 및 무선 기능 일괄 차단 (Wi-Fi 개별 허용 가능)"
                right={
                  <ToggleSwitch
                    checked={extra.airplaneMode}
                    onChange={() => {
                      const next = !extra.airplaneMode;
                      updateExtra({
                        airplaneMode: next,
                        ...(next ? { bluetoothEnabled: false, hotspot: false } : {}),
                      });
                      if (next) onUpdateState({ wifiEnabled: false });
                      showToast(next ? '비행기 모드를 켰습니다.' : '비행기 모드를 껐습니다.');
                    }}
                    label="비행기 모드 토글"
                    accent="amber"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="핫스팟 · VPN · DNS">
              <SettingRow
                title="모바일 핫스팟 및 테더링"
                subtitle={
                  extra.hotspot
                    ? `활성 (${extra.hotspotBand}) · SSID: LinOS-AP`
                    : '사용 안 함'
                }
                right={
                  <ToggleSwitch
                    checked={extra.hotspot && !extra.airplaneMode}
                    disabled={extra.airplaneMode}
                    onChange={() => updateExtra({ hotspot: !extra.hotspot })}
                    label="핫스팟 토글"
                  />
                }
              />
              {extra.hotspot && !extra.airplaneMode && (
                <div className="py-2.5">
                  <div className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    핫스팟 대역
                  </div>
                  <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                    {(['2.4GHz', '5GHz'] as const).map((band) => (
                      <button
                        key={band}
                        type="button"
                        onClick={() => updateExtra({ hotspotBand: band })}
                        className={`min-h-[34px] flex-1 rounded-lg text-xs font-medium ${
                          extra.hotspotBand === band
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        {band}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <SettingRow
                title="VPN"
                subtitle={extra.vpnEnabled ? 'WireGuard 터널 연결됨' : '연결되지 않음'}
                right={
                  <ToggleSwitch
                    checked={extra.vpnEnabled}
                    onChange={() => updateExtra({ vpnEnabled: !extra.vpnEnabled })}
                    label="VPN 토글"
                    accent="emerald"
                  />
                }
              />
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">프라이빗 DNS</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['auto', '자동'],
                      ['cloudflare', 'Cloudflare 1.1.1.1'],
                      ['adguard', 'AdGuard 차단'],
                      ['custom', '직접 입력'],
                      ['off', '사용 안 함'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateExtra({ privateDns: val })}
                      className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-medium transition-colors ${
                        extra.privateDns === val
                          ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'border-slate-200 text-slate-600 dark:border-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {extra.privateDns === 'custom' && (
                  <input
                    type="text"
                    value={extra.customDnsHost}
                    onChange={(e) => updateExtra({ customDnsHost: e.target.value })}
                    placeholder="예: dns.adguard-dns.com"
                    className="mt-2 min-h-[38px] w-full rounded-xl border border-slate-200 bg-stone-50 px-3 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                  />
                )}
              </div>
            </SectionGroup>
          </>
        );

      case 'devices':
        return (
          <>
            <SectionGroup label="무선 주변 기기">
              <SettingRow
                title="Bluetooth"
                subtitle={extra.bluetoothEnabled ? '켜짐 · 주변 기기에서 검색 가능' : '꺼짐'}
                right={
                  <ToggleSwitch
                    checked={extra.bluetoothEnabled}
                    onChange={() => updateExtra({ bluetoothEnabled: !extra.bluetoothEnabled })}
                    label="Bluetooth 토글"
                  />
                }
              />
              {extra.bluetoothEnabled && (
                <div className="py-2 text-xs text-slate-600 dark:text-zinc-300">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                      저장된 기기 (눌러서 연결 전환)
                    </span>
                    <button
                      type="button"
                      onClick={handleScanBluetooth}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <RefreshCw className={`h-3 w-3 ${scanningBt ? 'animate-spin' : ''}`} />
                      <span>{scanningBt ? '검색 중...' : '새 기기 검색'}</span>
                    </button>
                  </div>
                  <div className="space-y-1">
                    {extra.btDevices.map((dev) => (
                      <button
                        key={dev.id}
                        type="button"
                        onClick={() => {
                          updateExtra({
                            btDevices: extra.btDevices.map((d) =>
                              d.id === dev.id ? { ...d, connected: !d.connected } : d,
                            ),
                          });
                          showToast(
                            dev.connected ? `${dev.name} 연결 해제됨` : `${dev.name} 연결됨`,
                          );
                        }}
                        className="flex min-h-[42px] w-full items-center justify-between rounded-xl px-2.5 text-left hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                      >
                        <div>
                          <div className="text-xs font-medium text-slate-900 dark:text-zinc-100">
                            {dev.name}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                            {dev.kind}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-medium ${
                            dev.connected
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {dev.connected ? '연결됨' : '페어링됨'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <SettingRow
                title="NFC"
                subtitle="비접촉 결제 및 태그 읽기"
                right={
                  <ToggleSwitch
                    checked={extra.nfcEnabled}
                    onChange={() => updateExtra({ nfcEnabled: !extra.nfcEnabled })}
                    label="NFC 토글"
                  />
                }
              />
              <SettingRow
                title="Quick Share (빠른 공유)"
                subtitle="주변 안드로이드/리눅스 기기와 무선 파일 전송"
                right={
                  <ToggleSwitch
                    checked={extra.quickShare}
                    onChange={() => updateExtra({ quickShare: !extra.quickShare })}
                    label="Quick Share 토글"
                  />
                }
              />
              <SettingRow
                title="화면 미러링 (Smart View / Cast)"
                subtitle={extra.screenCast ? '외부 모니터 탐색 중' : '사용 안 함'}
                right={
                  <ToggleSwitch
                    checked={extra.screenCast}
                    onChange={() => updateExtra({ screenCast: !extra.screenCast })}
                    label="화면 미러링 토글"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="USB 연결 용도">
              {(
                [
                  ['mtp', '파일 전송 (MTP)', '사진·다운로드 폴더 공유'],
                  ['adb', 'USB 디버깅 / ADB 브리지', 'PC에서 LinOS 자동 설치용'],
                  ['tether', 'USB 테더링', '휴대폰 인터넷을 PC로 공유'],
                  ['ptp', '사진 전송 (PTP)', '카메라 이미지 가져오기'],
                  ['charge', '충전만 하기', '데이터 연결 차단'],
                ] as const
              ).map(([mode, title, sub]) => (
                <SettingRow
                  key={mode}
                  title={title}
                  subtitle={sub}
                  onClick={() => handleUsbModeChange(mode)}
                  right={
                    extra.usbMode === mode ? (
                      <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <Usb className="h-4 w-4 text-slate-300 dark:text-zinc-600" />
                    )
                  }
                />
              ))}
            </SectionGroup>
          </>
        );

      case 'display':
        return (
          <>
            <SectionGroup label="밝기 및 색감">
              <div className="py-3">
                <div className="mb-2 flex items-center justify-between text-[13px] font-medium">
                  <span>화면 밝기</span>
                  <span className="tabular-nums text-xs text-slate-500 dark:text-zinc-400">
                    {systemState.brightness}%
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={systemState.brightness}
                  onChange={(e) => onUpdateState({ brightness: Number(e.target.value) })}
                  className="h-2 w-full accent-blue-600"
                  aria-label="화면 밝기"
                />
              </div>
              <SettingRow
                title="밝기 자동 조절"
                subtitle="주변 조도에 맞춰 화면 밝기 자동 변경"
                right={
                  <ToggleSwitch
                    checked={extra.autoBrightness}
                    onChange={() => updateExtra({ autoBrightness: !extra.autoBrightness })}
                    label="자동 밝기 토글"
                  />
                }
              />
              <SettingRow
                title="다크 테마"
                subtitle={systemState.darkMode ? '어두운 화면 사용 중' : '밝은 화면 사용 중'}
                right={
                  <ToggleSwitch
                    checked={systemState.darkMode}
                    onChange={() => onUpdateState({ darkMode: !systemState.darkMode })}
                    label="다크 테마 토글"
                  />
                }
              />
              <SettingRow
                title="블루라이트 차단 (야간 모드)"
                subtitle={extra.nightLight ? `따뜻한 색감 강도 ${extra.nightLightStrength}%` : '꺼짐'}
                right={
                  <ToggleSwitch
                    checked={extra.nightLight}
                    onChange={() => updateExtra({ nightLight: !extra.nightLight })}
                    label="블루라이트 차단 토글"
                    accent="amber"
                  />
                }
              />
              {extra.nightLight && (
                <div className="py-2.5">
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={extra.nightLightStrength}
                    onChange={(e) => updateExtra({ nightLightStrength: Number(e.target.value) })}
                    className="h-2 w-full accent-amber-500"
                    aria-label="야간 모드 강도"
                  />
                </div>
              )}
            </SectionGroup>

            <SectionGroup label="화면 부드러움 · 글꼴 · 잠금">
              <div className="py-2.5">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[13px] font-medium">화면 주사율</span>
                  {extra.batterySaver && (
                    <span className="text-[10.5px] text-amber-600 dark:text-amber-400">
                      절전 모드 중 60Hz 고정
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {([60, 90, 120] as const).map((hz) => (
                    <button
                      key={hz}
                      type="button"
                      disabled={extra.batterySaver && hz > 60}
                      onClick={() => updateExtra({ refreshRate: hz })}
                      className={`min-h-[36px] flex-1 rounded-lg text-xs font-medium tabular-nums transition-colors disabled:opacity-40 ${
                        effectiveRefreshRate === hz
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {hz}Hz
                    </button>
                  ))}
                </div>
              </div>
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">글꼴 크기</div>
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(
                    [
                      ['small', '작게'],
                      ['default', '기본'],
                      ['large', '크게'],
                      ['xlarge', '매우 크게'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateExtra({ fontScale: val })}
                      className={`min-h-[34px] flex-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                        extra.fontScale === val
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">화면 자동 꺼짐 시간</div>
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(['30s', '1m', '2m', '5m', '10m'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateExtra({ screenTimeout: t })}
                      className={`min-h-[34px] flex-1 rounded-lg text-[11px] font-medium tabular-nums transition-colors ${
                        extra.screenTimeout === t
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {t.replace('s', '초').replace('m', '분')}
                    </button>
                  ))}
                </div>
              </div>
              <SettingRow
                title="Always-On Display (항상 표시)"
                subtitle="잠금 화면에 시계 및 배터리 잔량 유지"
                right={
                  <ToggleSwitch
                    checked={extra.alwaysOnDisplay}
                    onChange={() => updateExtra({ alwaysOnDisplay: !extra.alwaysOnDisplay })}
                    label="AOD 토글"
                  />
                }
              />
              <SettingRow
                title="화면 자동 회전"
                subtitle="휴대폰을 가로로 돌리면 자동으로 가로 모드 전환"
                right={
                  <ToggleSwitch
                    checked={autoRotate ?? extra.autoRotate}
                    onChange={() => {
                      if (onToggleAutoRotate) onToggleAutoRotate();
                      updateExtra({ autoRotate: !(autoRotate ?? extra.autoRotate) });
                    }}
                    label="자동 회전 토글"
                  />
                }
              />
              {onToggleLandscape && (
                <SettingRow
                  title="가로 / 세로 모드 즉시 전환"
                  subtitle={isLandscape ? '현재: 가로 모드 (6×4 홈 화면)' : '현재: 세로 모드 (4×6 홈 화면)'}
                  right={
                    <button
                      type="button"
                      onClick={onToggleLandscape}
                      className="min-h-[34px] rounded-lg bg-blue-600 px-3 text-xs font-medium text-white whitespace-nowrap"
                    >
                      {isLandscape ? '세로로 전환' : '가로로 전환'}
                    </button>
                  }
                />
              )}
            </SectionGroup>
          </>
        );

      case 'wallpaper':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[13px] font-semibold">테마 및 배경화면</span>
                <button
                  type="button"
                  onClick={() => onUpdateState({ darkMode: !systemState.darkMode })}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-xs font-medium text-slate-800 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  {systemState.darkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                  <span>{systemState.darkMode ? '다크 모드' : '라이트 모드'}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {WALLPAPERS.map((wp) => {
                  const active = systemState.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdateState({ wallpaperId: wp.id })}
                      className={`group relative overflow-hidden rounded-xl border-2 text-left transition-all ${
                        active ? 'border-blue-600' : 'border-transparent'
                      }`}
                    >
                      <div className="relative aspect-[9/14] w-full overflow-hidden bg-slate-900">
                        <img
                          src={wp.src}
                          alt={wp.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-1.5">
                          <div className="truncate text-[10px] font-medium text-white">{wp.name}</div>
                        </div>
                        {active && (
                          <div className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                            <Check className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[13px] font-semibold">아이콘 팩 및 모양</span>
                <div className="flex items-center gap-1.5">
                  {[
                    { icon: Globe, gradient: 'from-orange-500 to-rose-600' },
                    { icon: Terminal, gradient: 'from-zinc-700 to-zinc-950' },
                    { icon: FolderOpen, gradient: 'from-sky-500 to-blue-600' },
                  ].map((sample, idx) => {
                    const Icon = sample.icon;
                    const themed = getIconPackClasses(systemState.iconPack, sample.gradient);
                    return (
                      <div
                        key={idx}
                        className={`flex h-7 w-7 items-center justify-center ${getIconShapeClass(systemState.iconShape)} ${themed.container}`}
                      >
                        <Icon className={`h-3.5 w-3.5 ${themed.icon}`} />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {ICON_PACKS.map((pack) => {
                  const active = systemState.iconPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => onUpdateState({ iconPack: pack.id })}
                      className={`min-h-[46px] rounded-xl border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{pack.name}</div>
                      <div className="text-[10px] opacity-75">{pack.subtitle}</div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                {ICON_SHAPES.map((shape) => {
                  const active = systemState.iconShape === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onUpdateState({ iconShape: shape.id })}
                      className={`min-h-[36px] flex-1 whitespace-nowrap rounded-lg text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {shape.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <SectionGroup label="홈 화면 구성">
              <SettingRow
                title="홈 화면 배열"
                subtitle="4 × 6 고정 (24개 초과 시 다음 페이지 자동 생성)"
              />
              <SettingRow
                title="테마 아이콘 (베타)"
                subtitle="배경화면 색상에 맞춰 아이콘 톤 통일"
                right={
                  <ToggleSwitch
                    checked={extra.themedIcons}
                    onChange={() => {
                      const next = !extra.themedIcons;
                      updateExtra({ themedIcons: next });
                      if (next) onUpdateState({ iconPack: 'mono-minimal' });
                    }}
                    label="테마 아이콘 토글"
                  />
                }
              />
            </SectionGroup>
          </>
        );

      case 'sound':
        return (
          <>
            <SectionGroup label="소리 모드">
              <div className="py-2.5">
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(
                    [
                      ['sound', '소리'],
                      ['vibrate', '진동'],
                      ['mute', '무음'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateExtra({ soundMode: mode })}
                      className={`min-h-[36px] flex-1 rounded-lg text-xs font-medium ${
                        extra.soundMode === mode
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </SectionGroup>

            <SectionGroup label="음량 조절">
              <VolumeSlider
                label="미디어 볼륨"
                value={systemState.volume}
                onChange={(val) => onUpdateState({ volume: val })}
              />
              <VolumeSlider
                label="벨소리 볼륨"
                value={extra.ringVolume}
                disabled={extra.soundMode !== 'sound' || extra.dndEnabled}
                onChange={(val) => updateExtra({ ringVolume: val })}
              />
              <VolumeSlider
                label="알림 볼륨"
                value={extra.notifVolume}
                disabled={extra.soundMode !== 'sound' || extra.dndEnabled}
                onChange={(val) => updateExtra({ notifVolume: val })}
              />
              <VolumeSlider
                label="알람 볼륨"
                value={extra.alarmVolume}
                onChange={(val) => updateExtra({ alarmVolume: val })}
              />
              <VolumeSlider
                label="통화 볼륨"
                value={extra.callVolume}
                onChange={(val) => updateExtra({ callVolume: val })}
              />
            </SectionGroup>

            <SectionGroup label="모드 및 피드백">
              <SettingRow
                title="방해 금지 모드"
                subtitle="알람 외 모든 알림 소리·진동 음소거"
                right={
                  <ToggleSwitch
                    checked={extra.dndEnabled}
                    onChange={() => updateExtra({ dndEnabled: !extra.dndEnabled })}
                    label="방해 금지 토글"
                    accent="amber"
                  />
                }
              />
              <SettingRow
                title="진동 및 햅틱"
                subtitle="키보드 입력 및 제스처 피드백 진동"
                right={
                  <ToggleSwitch
                    checked={extra.hapticsEnabled}
                    onChange={() => updateExtra({ hapticsEnabled: !extra.hapticsEnabled })}
                    label="진동 토글"
                  />
                }
              />
              <SettingRow
                title="터치 소리"
                subtitle="화면 항목을 누를 때 작은 클릭 소리"
                right={
                  <ToggleSwitch
                    checked={extra.touchSounds}
                    onChange={() => updateExtra({ touchSounds: !extra.touchSounds })}
                    label="터치 소리 토글"
                  />
                }
              />
              <SettingRow
                title="키보드 입력 소리"
                subtitle="가상 키보드 타이핑 효과음"
                right={
                  <ToggleSwitch
                    checked={extra.keyboardSound}
                    onChange={() => updateExtra({ keyboardSound: !extra.keyboardSound })}
                    label="키보드 소리 토글"
                  />
                }
              />
            </SectionGroup>
          </>
        );

      case 'notifications':
        return (
          <>
            <SectionGroup label="기본 알림 옵션">
              <SettingRow
                title="앱 알림 허용"
                subtitle="설치된 리눅스 및 안드로이드 앱 알림"
                right={
                  <ToggleSwitch
                    checked={extra.appNotifs}
                    onChange={() => updateExtra({ appNotifs: !extra.appNotifs })}
                    label="앱 알림 토글"
                  />
                }
              />
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">잠금 화면 알림 표시</div>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(
                    [
                      ['show', '전체 표시'],
                      ['sensitive', '내용 숨김'],
                      ['hide', '표시 안 함'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateExtra({ lockNotifStyle: val })}
                      className={`min-h-[34px] flex-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                        extra.lockNotifStyle === val
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <SettingRow
                title="알림 배지 (점 표시)"
                subtitle="확인하지 않은 알림이 있을 때 아이콘에 점 표시"
                right={
                  <ToggleSwitch
                    checked={extra.notifBadges}
                    onChange={() => updateExtra({ notifBadges: !extra.notifBadges })}
                    label="알림 배지 토글"
                  />
                }
              />
              <SettingRow
                title="대화 버블 알림"
                subtitle="메시지/AI 응답을 플로팅 버블로 표시"
                right={
                  <ToggleSwitch
                    checked={extra.bubbleNotifs}
                    onChange={() => updateExtra({ bubbleNotifs: !extra.bubbleNotifs })}
                    label="버블 알림 토글"
                  />
                }
              />
              <SettingRow
                title="알림 기록 저장"
                subtitle="실수로 지운 최근 알림을 24시간 보관"
                right={
                  <ToggleSwitch
                    checked={extra.notifHistory}
                    onChange={() => updateExtra({ notifHistory: !extra.notifHistory })}
                    label="알림 기록 토글"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="앱별 알림 관리">
              {(
                [
                  ['firefox', 'Firefox 브라우저'],
                  ['playstore', 'Google Play 스토어'],
                  ['termux', 'Termux / Linux 세션'],
                  ['localai', '로컬 AI (모델 다운로드 완료)'],
                ] as const
              ).map(([key, label]) => (
                <SettingRow
                  key={key}
                  title={label}
                  right={
                    <ToggleSwitch
                      checked={extra.appNotifs && extra.perAppNotifs[key]}
                      disabled={!extra.appNotifs}
                      onChange={() =>
                        updateExtra({
                          perAppNotifs: {
                            ...extra.perAppNotifs,
                            [key]: !extra.perAppNotifs[key],
                          },
                        })
                      }
                      label={`${label} 알림`}
                    />
                  }
                />
              ))}
            </SectionGroup>
          </>
        );

      case 'apps':
        return (
          <>
            <SectionGroup label="기본 앱">
              <SettingRow
                title="기본 브라우저"
                subtitle="Firefox (org.mozilla.firefox · APK 포함)"
                onClick={() => onOpenApp?.('firefox')}
                right={<ChevronRight className="h-4 w-4 text-slate-400" />}
              />
              <SettingRow
                title="기본 앱 스토어"
                subtitle="Google Play 스토어 / 소프트웨어 관리자"
                onClick={() => onOpenApp?.('playstore')}
                right={<ChevronRight className="h-4 w-4 text-slate-400" />}
              />
              <SettingRow
                title="기본 터미널"
                subtitle={`Termux / ${DISTRO_LABELS[systemState.distro].name}`}
                onClick={() => onOpenApp?.('terminal')}
                right={<ChevronRight className="h-4 w-4 text-slate-400" />}
              />
              <SettingRow
                title="로컬 AI 앱"
                subtitle="Qwen3 / Hugging Face GGUF · CLI 관리"
                onClick={() => onOpenApp?.('localai')}
                right={<ChevronRight className="h-4 w-4 text-slate-400" />}
              />
            </SectionGroup>

            <SectionGroup label="APK 실행 엔진">
              {(
                [
                  ['waydroid', 'Waydroid (권장 · 고성능)', 'Android 컨테이너로 Play 스토어 및 APK 네이티브 실행'],
                  ['bridge', 'Android 브리지 (Termux)', '루팅 없이 호스트 안드로이드 앱 연동'],
                ] as const
              ).map(([engine, title, sub]) => (
                <SettingRow
                  key={engine}
                  title={title}
                  subtitle={sub}
                  onClick={() => {
                    updateExtra({ apkEngine: engine });
                    showToast(`APK 엔진: ${engine === 'waydroid' ? 'Waydroid' : 'Android 브리지'}`);
                  }}
                  right={
                    extra.apkEngine === engine ? (
                      <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    ) : undefined
                  }
                />
              ))}
            </SectionGroup>

            <SectionGroup label="특수 앱 액세스">
              <SettingRow
                title="출처를 알 수 없는 앱 설치 허용"
                subtitle="F-Droid Termux · LinOS 준비앱 APK 설치"
                right={
                  <ToggleSwitch
                    checked={extra.unknownSources}
                    onChange={() => updateExtra({ unknownSources: !extra.unknownSources })}
                    label="알 수 없는 앱 설치 허용"
                    accent="emerald"
                  />
                }
              />
              <SettingRow
                title="모든 파일 접근 권한 (/sdcard)"
                subtitle="리눅스와 다운로드·문서 폴더 공유"
                right={
                  <ToggleSwitch
                    checked={systemState.androidStorageMounted}
                    onChange={() =>
                      onUpdateState({ androidStorageMounted: !systemState.androidStorageMounted })
                    }
                    label="모든 파일 접근 권한"
                  />
                }
              />
            </SectionGroup>
          </>
        );

      case 'battery':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    현재 배터리 · 31°C · 양호
                  </div>
                  <div className="text-3xl font-bold tabular-nums tracking-tight">86%</div>
                </div>
                <div className="text-right text-[11px] text-slate-500 dark:text-zinc-400">
                  {extra.batterySaver ? '절전 모드 · 약 18시간 남음' : '일반 모드 · 약 14시간 남음'}
                </div>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                <div
                  className={`h-full w-[86%] rounded-full ${
                    extra.batterySaver ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
              </div>
            </div>

            <SectionGroup label="배터리 최적화 및 수명 보호">
              <SettingRow
                title="배터리 절약 모드"
                subtitle="백그라운드 동기화 제한 및 화면 주사율 60Hz 고정"
                right={
                  <ToggleSwitch
                    checked={extra.batterySaver}
                    onChange={() => updateExtra({ batterySaver: !extra.batterySaver })}
                    label="배터리 절약 토글"
                    accent="amber"
                  />
                }
              />
              <SettingRow
                title="적응형 배터리"
                subtitle="자주 쓰지 않는 앱의 대기 전력 자동 절감"
                right={
                  <ToggleSwitch
                    checked={extra.adaptiveBattery}
                    onChange={() => updateExtra({ adaptiveBattery: !extra.adaptiveBattery })}
                    label="적응형 배터리 토글"
                  />
                }
              />
              <SettingRow
                title="충전 보호 (85% 제한)"
                subtitle="장시간 충전 시 배터리 수명 저하 방지"
                right={
                  <ToggleSwitch
                    checked={extra.chargeLimit85}
                    onChange={() => updateExtra({ chargeLimit85: !extra.chargeLimit85 })}
                    label="충전 보호 토글"
                    accent="emerald"
                  />
                }
              />
              <SettingRow
                title="Termux 백그라운드 제한 없음"
                subtitle="Android 12+ signal 9 강제 종료 방지용 (꼭 켜두세요)"
                right={
                  <ToggleSwitch
                    checked={extra.termuxUnrestricted}
                    onChange={() => updateExtra({ termuxUnrestricted: !extra.termuxUnrestricted })}
                    label="Termux 백그라운드 보호 토글"
                    accent="emerald"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="주요 앱 배터리 사용량">
              <SettingRow title="로컬 AI (llama-server)" subtitle="실행 시 18% · GPU/NPU 활용" />
              <SettingRow title="Firefox 브라우저" subtitle="11% · 화면 켜짐 2시간 10분" />
              <SettingRow title="Termux / X11 세션" subtitle="6% · 제한 없음 활성" />
            </SectionGroup>
          </>
        );

      case 'storage':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-semibold">내부 저장공간 (UFS 4.0)</span>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-zinc-400">
                  {storageStats.usedGb} GB / {storageStats.totalGb} GB
                </span>
              </div>
              <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                <div className="h-full bg-blue-500" style={{ width: `${storageStats.osPct}%` }} />
                <div className="h-full bg-violet-500" style={{ width: `${storageStats.aiPct}%` }} />
                <div className="h-full bg-emerald-500" style={{ width: `${storageStats.appsPct}%` }} />
                <div className="h-full bg-amber-400" style={{ width: `${storageStats.cachePct}%` }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                <span>시스템 {storageStats.osGb}GB</span>
                <span>AI 스왑 {storageStats.aiSwapGb}GB</span>
                <span>앱 {storageStats.appsGb}GB</span>
                <span>캐시 {storageStats.cacheGb}GB</span>
                <span className="font-medium text-slate-700 dark:text-zinc-200">
                  여유 {storageStats.freeGb}GB
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (extra.cacheMb <= 0) {
                    showToast('정리할 임시 캐시가 없습니다.');
                    return;
                  }
                  const freed = (extra.cacheMb / 1024).toFixed(1);
                  updateExtra({ cacheMb: 0 });
                  showToast(`임시 캐시 ${freed}GB를 정리했습니다.`);
                }}
                className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 text-xs font-medium text-slate-800 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {extra.cacheMb > 0 ? `임시 캐시 정리 (${storageStats.cacheGb}GB)` : '캐시가 깨끗합니다'}
                </span>
              </button>
            </div>

            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[13px] font-semibold">통합 메모리 / AI VRAM 풀</span>
                <span className="text-sm font-bold tabular-nums text-blue-600 dark:text-blue-400">
                  {memPlan.targetTotalGb} GB
                </span>
              </div>
              <p className="mb-3 text-[11px] text-slate-500 dark:text-zinc-400">
                물리 RAM({memPlan.physicalRamGb}GB) + ZRAM({memPlan.zramGb}GB) + UFS 스왑({memPlan.swapfileGb}GB) → 최대 {MAX_UNIFIED_VRAM_GB}GB
              </p>

              <div className="mb-2 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                기기 물리 RAM 선택
              </div>
              <div className="mb-3 flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                {PHYSICAL_RAM_OPTIONS.map((ram) => (
                  <button
                    key={ram}
                    type="button"
                    onClick={() =>
                      onUpdateState({
                        physicalRamGb: ram,
                        unifiedVramGb: Math.max(ram, systemState.unifiedVramGb),
                      })
                    }
                    className={`min-h-[34px] flex-1 rounded-lg text-xs font-medium tabular-nums ${
                      systemState.physicalRamGb === ram
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    {ram}G
                  </button>
                ))}
              </div>

              <input
                type="range"
                min={systemState.physicalRamGb}
                max={MAX_UNIFIED_VRAM_GB}
                step={2}
                value={systemState.unifiedVramGb}
                onChange={(e) => onUpdateState({ unifiedVramGb: Number(e.target.value) })}
                className="mb-2 h-2 w-full accent-blue-600"
                aria-label="통합 AI VRAM 크기"
              />
              <div className="flex flex-wrap gap-1.5">
                {UNIFIED_VRAM_PRESETS.filter((p) => p >= systemState.physicalRamGb).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onUpdateState({ unifiedVramGb: preset })}
                    className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-medium tabular-nums ${
                      systemState.unifiedVramGb === preset
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {preset}GB
                  </button>
                ))}
              </div>
              <div className="mt-2.5 text-[11px] text-slate-500 dark:text-zinc-400">
                추천 모델: {memPlan.modelRecommendation} · {memPlan.speedProfile}
              </div>
              {onOpenApp && (
                <button
                  type="button"
                  onClick={() => onOpenApp('localai')}
                  className="mt-3 min-h-[38px] w-full rounded-xl bg-blue-600 text-xs font-semibold text-white"
                >
                  로컬 AI 앱에서 모델 다운로드 열기
                </button>
              )}
            </div>
          </>
        );

      case 'security':
        return (
          <>
            <SectionGroup label="기기 잠금 및 보안">
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">화면 잠금 방식</div>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(
                    [
                      ['none', '사용 안 함'],
                      ['pin', 'PIN'],
                      ['pattern', '패턴'],
                    ] as const
                  ).map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        updateExtra({ screenLockType: type });
                        showToast(`화면 잠금 방식: ${label}`);
                      }}
                      className={`min-h-[36px] flex-1 rounded-lg text-xs font-medium ${
                        extra.screenLockType === type
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <SettingRow
                title="지문 및 생체 인증"
                subtitle="잠금 해제 및 중요 설정 확인에 사용"
                right={
                  <ToggleSwitch
                    checked={extra.biometrics}
                    onChange={() => updateExtra({ biometrics: !extra.biometrics })}
                    label="생체 인증 토글"
                  />
                }
              />
              <SettingRow
                title="Google Play 프로텍트"
                subtitle="악성 APK 설치 여부 사전 검사"
                right={
                  <ToggleSwitch
                    checked={extra.playProtect}
                    onChange={() => updateExtra({ playProtect: !extra.playProtect })}
                    label="Play 프로텍트 토글"
                    accent="emerald"
                  />
                }
              />
              <SettingRow
                title="내 기기 찾기"
                subtitle="분실 시 위치 조회 및 원격 잠금 지원"
                right={
                  <ToggleSwitch
                    checked={extra.findMyDevice}
                    onChange={() => updateExtra({ findMyDevice: !extra.findMyDevice })}
                    label="내 기기 찾기 토글"
                  />
                }
              />
              <SettingRow
                title="출처를 알 수 없는 앱 설치 허용"
                subtitle="F-Droid Termux · LinOS 준비앱 APK 설치 시 필요"
                right={
                  <ToggleSwitch
                    checked={extra.unknownSources}
                    onChange={() => updateExtra({ unknownSources: !extra.unknownSources })}
                    label="알 수 없는 앱 허용 토글"
                    accent="emerald"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="개인정보 권한 제어">
              <SettingRow
                title="카메라 액세스"
                right={
                  <ToggleSwitch
                    checked={extra.permCamera}
                    onChange={() => updateExtra({ permCamera: !extra.permCamera })}
                    label="카메라 액세스"
                  />
                }
              />
              <SettingRow
                title="마이크 액세스"
                right={
                  <ToggleSwitch
                    checked={extra.permMic}
                    onChange={() => updateExtra({ permMic: !extra.permMic })}
                    label="마이크 액세스"
                  />
                }
              />
              <SettingRow
                title="위치 서비스"
                right={
                  <ToggleSwitch
                    checked={extra.permLocation}
                    onChange={() => updateExtra({ permLocation: !extra.permLocation })}
                    label="위치 서비스"
                  />
                }
              />
              <SettingRow
                title="클립보드 접근 알림 표시"
                subtitle="앱이 복사한 텍스트를 읽을 때 안내"
                right={
                  <ToggleSwitch
                    checked={extra.clipboardAlert}
                    onChange={() => updateExtra({ clipboardAlert: !extra.clipboardAlert })}
                    label="클립보드 알림"
                  />
                }
              />
              <SettingRow
                title="클립보드 보관 시간 무제한"
                subtitle={
                  kb.clipboardUnlimited
                    ? '1시간 자동 삭제 해제됨 · 영구 보관 (Gboard 개조)'
                    : '기본 모드 · 1시간 경과 시 자동 삭제'
                }
                right={
                  <ToggleSwitch
                    checked={kb.clipboardUnlimited}
                    onChange={() => {
                      onUpdateGboardSettings?.({ clipboardUnlimited: !kb.clipboardUnlimited });
                      showToast(
                        !kb.clipboardUnlimited
                          ? '클립보드 시간 무제한 보관이 켜졌습니다.'
                          : '기본 1시간 자동 삭제 모드로 전환되었습니다.',
                      );
                    }}
                    label="클립보드 무제한 보관 토글"
                    accent="emerald"
                  />
                }
              />
            </SectionGroup>
          </>
        );

      case 'accessibility':
        return (
          <SectionGroup>
            <SettingRow
              title="플로팅 터치패드 열기"
              subtitle="데스크톱 리눅스용 가상 마우스 커서 즉시 사용"
              onClick={() => {
                if (onOpenTouchpad) {
                  onOpenTouchpad();
                  showToast('플로팅 터치패드를 켰습니다.');
                }
              }}
              right={<ChevronRight className="h-4 w-4 text-slate-400" />}
            />
            <SettingRow
              title="큰 글씨 모드"
              subtitle="설정 및 설명 텍스트를 더 읽기 쉽게 확대"
              right={
                <ToggleSwitch
                  checked={extra.largeText}
                  onChange={() => updateExtra({ largeText: !extra.largeText })}
                  label="큰 글씨 토글"
                />
              }
            />
            <SettingRow
              title="고대비 텍스트"
              subtitle="문자 경계를 또렷하게 표시"
              right={
                <ToggleSwitch
                  checked={extra.highContrast}
                  onChange={() => updateExtra({ highContrast: !extra.highContrast })}
                  label="고대비 토글"
                />
              }
            />
            <SettingRow
              title="흑백 모드 (그레이스케일)"
              subtitle="눈 피로를 줄이기 위해 색상 제거"
              right={
                <ToggleSwitch
                  checked={extra.grayscale}
                  onChange={() => updateExtra({ grayscale: !extra.grayscale })}
                  label="흑백 모드 토글"
                />
              }
            />
            <SettingRow
              title="화면 확대 제스처"
              subtitle="세 번 탭하여 화면 부분 확대"
              right={
                <ToggleSwitch
                  checked={extra.magnification}
                  onChange={() => updateExtra({ magnification: !extra.magnification })}
                  label="화면 확대 토글"
                />
              }
            />
            <SettingRow
              title="모션 줄이기"
              subtitle="앱 전환 및 화면 애니메이션 최소화"
              right={
                <ToggleSwitch
                  checked={extra.reduceMotion}
                  onChange={() => updateExtra({ reduceMotion: !extra.reduceMotion })}
                  label="모션 줄이기 토글"
                />
              }
            />
            <div className="py-2.5">
              <div className="mb-2 text-[13px] font-medium">길게 누르기 인식 시간</div>
              <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                {(
                  [
                    ['short', '짧게 (0.3초)'],
                    ['medium', '보통 (0.5초)'],
                    ['long', '길게 (1.0초)'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateExtra({ touchHoldDelay: val })}
                    className={`min-h-[34px] flex-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      extra.touchHoldDelay === val
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </SectionGroup>
        );

      case 'system':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-2 text-[13px] font-semibold">리눅스 배포판 (ARM64)</div>
              <div className="grid grid-cols-2 gap-1.5">
                {distros.map((d) => {
                  const active = systemState.distro === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateState({ distro: d })}
                      className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <div className="truncate text-xs font-semibold">{DISTRO_LABELS[d].name}</div>
                      <div className="font-mono text-[10px] opacity-75">{DISTRO_LABELS[d].pkgMgr}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <SectionGroup label="계정 · 내비게이션 · 언어">
              <div className="py-2.5">
                <div className="mb-1.5 text-[12px] font-medium text-slate-700 dark:text-zinc-200">
                  터미널 사용자 이름 / 호스트 이름
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={systemState.username}
                    onChange={(e) =>
                      onUpdateState({ username: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') || 'user' })
                    }
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-stone-50 px-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                    aria-label="사용자 이름"
                  />
                  <input
                    type="text"
                    value={systemState.hostname}
                    onChange={(e) =>
                      onUpdateState({ hostname: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') || 'linos' })
                    }
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-stone-50 px-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                    aria-label="호스트 이름"
                  />
                </div>
              </div>
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">내비게이션 방식</div>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(
                    [
                      ['gesture', '제스처 (밀어서 홈)'],
                      ['buttons', '3버튼 (뒤로/홈/최근)'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateExtra({ navMode: mode })}
                      className={`min-h-[34px] flex-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                        extra.navMode === mode
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">시스템 언어</div>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {([
                    ['ko', '한국어'],
                    ['en', 'English'],
                  ] as const).map(([lang, label]) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => updateExtra({ language: lang })}
                      className={`min-h-[34px] flex-1 rounded-lg text-xs font-medium ${
                        extra.language === lang
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <SettingRow
                title="네트워크 제공 시간 자동 사용"
                subtitle={extra.timezone}
                right={
                  <ToggleSwitch
                    checked={extra.autoTimezone}
                    onChange={() => updateExtra({ autoTimezone: !extra.autoTimezone })}
                    label="자동 시간 토글"
                  />
                }
              />
              {!extra.autoTimezone && (
                <div className="py-2">
                  <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                    {(['Asia/Seoul', 'UTC', 'America/New_York'] as const).map((tz) => (
                      <button
                        key={tz}
                        type="button"
                        onClick={() => updateExtra({ timezone: tz })}
                        className={`min-h-[32px] flex-1 rounded-lg text-[10.5px] font-medium whitespace-nowrap ${
                          extra.timezone === tz
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                            : 'text-slate-600 dark:text-zinc-400'
                        }`}
                      >
                        {tz === 'America/New_York' ? 'New York' : tz}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <SettingRow
                title="기본 키보드 (화면 키보드)"
                subtitle={
                  kb.defaultKeyboard === 'gboard-mod'
                    ? `Gboard 개조 · ${kb.alwaysNumberRow ? '숫자 행 고정' : '일반'} · 클립보드 ${kb.clipboardUnlimited ? '무제한' : '1시간'}`
                    : getKeyboardLabel(kb.defaultKeyboard)
                }
                onClick={() => setPage('keyboard')}
                right={<ChevronRight className="h-4 w-4 text-slate-400" />}
              />
            </SectionGroup>

            <SectionGroup label="브리지 · 개발자 · 설치">
              <SettingRow
                title="Android /sdcard 브리지"
                subtitle="다운로드 및 사진 폴더를 리눅스와 공유"
                right={
                  <ToggleSwitch
                    checked={systemState.androidStorageMounted}
                    onChange={() =>
                      onUpdateState({ androidStorageMounted: !systemState.androidStorageMounted })
                    }
                    label="Android 저장소 브리지 토글"
                  />
                }
              />
              <SettingRow
                title="OpenSSH 서버 (:8022)"
                subtitle="원격 터미널 및 SFTP 파일 전송"
                right={
                  <ToggleSwitch
                    checked={systemState.sshEnabled}
                    onChange={() => onUpdateState({ sshEnabled: !systemState.sshEnabled })}
                    label="OpenSSH 토글"
                    accent="emerald"
                  />
                }
              />
              {extra.devModeUnlocked && (
                <SettingRow
                  title="개발자 옵션"
                  subtitle="USB 디버깅 · Phantom Process 해제 · Vulkan"
                  onClick={() => setPage('developer')}
                  right={<ChevronRight className="h-4 w-4 text-slate-400" />}
                />
              )}
              <SettingRow
                title="초기 설치 파일 / 준비앱 APK 안내"
                subtitle="Termux 한 줄 링크 및 GitHub Releases APK 확인"
                onClick={() => onOpenApp?.('installer')}
                right={<Download className="h-4 w-4 text-slate-400" />}
              />
            </SectionGroup>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>모든 설정 및 가상 파일시스템 초기화</span>
              </button>
            ) : (
              <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3 dark:border-rose-900 dark:bg-rose-950/40">
                <div className="mb-2 text-xs font-semibold text-rose-800 dark:text-rose-200">
                  정말 초기화할까요? 저장된 설정·아이콘·파일시스템이 기본값으로 돌아갑니다.
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[38px] flex-1 rounded-xl bg-white text-xs font-medium text-slate-700 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(STORAGE_KEY);
                      localStorage.removeItem('linos_android_settings_v1');
                      setExtra(DEFAULT_EXTRA);
                      setConfirmReset(false);
                      onResetOs();
                    }}
                    className="min-h-[38px] flex-1 rounded-xl bg-rose-600 text-xs font-semibold text-white"
                  >
                    초기화 실행
                  </button>
                </div>
              </div>
            )}
          </>
        );

      case 'keyboard':
        return (
          <>
            <SectionGroup label="기본 입력기 선택">
              {(
                [
                  {
                    id: 'gboard-mod' as KeyboardEngineId,
                    title: 'Gboard (개조 기본)',
                    sub: '일반 한글/영문 키보드 · 상단 숫자 행 고정 · 클립보드 시간 무제한',
                  },
                  {
                    id: 'gboard-stock' as KeyboardEngineId,
                    title: 'Gboard (순정)',
                    sub: '일반 문자 기본 실행 · Google 순정 동작',
                  },
                  {
                    id: 'aosp' as KeyboardEngineId,
                    title: 'AOSP 기본 키보드',
                    sub: '경량 기본 입력기',
                  },
                ]
              ).map((opt) => {
                const selected = kb.defaultKeyboard === opt.id;
                return (
                  <SettingRow
                    key={opt.id}
                    title={opt.title}
                    subtitle={opt.sub}
                    onClick={() => {
                      if (opt.id === 'gboard-mod') {
                        onUpdateGboardSettings?.({
                          defaultKeyboard: opt.id,
                          numberDefaultMode: false,
                          alwaysNumberRow: true,
                          clipboardUnlimited: true,
                        });
                      } else {
                        onUpdateGboardSettings?.({ defaultKeyboard: opt.id });
                      }
                      showToast(`기본 키보드 변경: ${opt.title}`);
                    }}
                    right={
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-300 dark:border-zinc-600'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    }
                  />
                );
              })}
            </SectionGroup>

            <SectionGroup label="Gboard 개조 패치 옵션">
              <SettingRow
                title="문자 모드에서 상단 숫자 행 고정"
                subtitle="한글/영문 입력 중에도 1~0 숫자 줄을 항상 표시"
                right={
                  <ToggleSwitch
                    checked={kb.alwaysNumberRow}
                    onChange={() =>
                      onUpdateGboardSettings?.({ alwaysNumberRow: !kb.alwaysNumberRow })
                    }
                    label="상단 숫자 행 고정"
                  />
                }
              />
              <SettingRow
                title="클립보드 시간 무제한 보관"
                subtitle={
                  kb.clipboardUnlimited
                    ? '1시간 자동 삭제 제한 해제됨 · 삭제 전까지 영구 보관'
                    : '꺼짐 · 1시간이 지난 비고정 항목은 자동 삭제'
                }
                right={
                  <ToggleSwitch
                    checked={kb.clipboardUnlimited}
                    onChange={() => {
                      const next = !kb.clipboardUnlimited;
                      onUpdateGboardSettings?.({ clipboardUnlimited: next });
                      showToast(
                        next
                          ? '클립보드 보관 시간이 무제한으로 설정되었습니다.'
                          : '기본 1시간 자동 삭제 모드로 변경되었습니다.',
                      );
                    }}
                    label="클립보드 무제한 보관"
                    accent="emerald"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="키보드 바로 테스트">
              <div className="space-y-2.5 py-2.5">
                <input
                  type="text"
                  value={kbTestText}
                  onChange={(e) => setKbTestText(e.target.value)}
                  placeholder="여기를 탭하고 아래 버튼으로 Gboard 테스트..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-stone-50 px-3 text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
                />
                <button
                  type="button"
                  onClick={() => {
                    onOpenKeyboard?.();
                    showToast('Gboard 개조 키보드를 열었습니다.');
                  }}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 active:scale-[0.99] transition-transform"
                >
                  <Keyboard className="h-4 w-4" />
                  <span>Gboard 키보드 열어 테스트하기</span>
                </button>
              </div>
            </SectionGroup>

            <SectionGroup label={`클립보드 보관함 (${kb.clipboardItems.length}개)`}>
              <div className="space-y-2 py-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <InfinityIcon className="h-3.5 w-3.5 text-emerald-500" />
                    {kb.clipboardUnlimited
                      ? '보관 정책: 시간 무제한 (만료 없음)'
                      : '보관 정책: 1시간 후 자동 만료'}
                  </span>
                  {kb.clipboardItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateGboardSettings?.({
                          clipboardItems: kb.clipboardItems.filter((item) => item.pinned),
                        });
                        showToast('고정되지 않은 클립보드 항목을 비웠습니다.');
                      }}
                      className="text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
                    >
                      비고정 비우기
                    </button>
                  )}
                </div>

                {kb.clipboardItems.length === 0 ? (
                  <div className="rounded-xl bg-slate-100 py-4 text-center text-[11px] text-slate-500 dark:bg-zinc-800/60 dark:text-zinc-400">
                    저장된 클립보드 항목이 없습니다.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {kb.clipboardItems.map((item) => {
                      const olderThanHour = Date.now() - item.createdAt >= 1000 * 60 * 60;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 rounded-xl bg-slate-100/90 px-3 py-2 dark:bg-zinc-800/70"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-mono text-[11px] font-medium">
                              {item.text}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-zinc-400">
                              <span>{formatClipAge(item.createdAt)}</span>
                              {olderThanHour && kb.clipboardUnlimited && (
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                  만료 안 됨 · 무제한
                                </span>
                              )}
                              {item.pinned && (
                                <span className="font-semibold text-blue-600 dark:text-blue-400">
                                  고정됨
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateGboardSettings?.({
                                clipboardItems: kb.clipboardItems.filter((c) => c.id !== item.id),
                              })
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                            aria-label="클립 항목 삭제"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </SectionGroup>

            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-3 text-[11px] leading-relaxed text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
              실제 안드로이드 기기에서는 <strong>설정 → 시스템 → 키보드</strong>에서 Gboard를 기본으로 두고,
              <strong> Gboard 설정 → 환경설정 → 숫자 행</strong>을 켜며, 1시간 제한 없는 클립보드는
              고정(Pin) 기능 또는 개조(Mod) 모듈을 함께 적용해 사용할 수 있습니다.
            </div>
          </>
        );

      case 'developer':
        return (
          <>
            <SectionGroup>
              <SettingRow
                title="개발자 옵션 사용"
                subtitle="끄면 시스템 메뉴에서 숨겨집니다 (빌드 번호 7번 탭으로 복원)"
                right={
                  <ToggleSwitch
                    checked={extra.devModeUnlocked}
                    onChange={() => {
                      updateExtra({ devModeUnlocked: false });
                      setPage('system');
                      showToast('개발자 옵션을 껐습니다.');
                    }}
                    label="개발자 옵션 마스터 스위치"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="디버깅 및 리눅스 안정화">
              <SettingRow
                title="USB 디버깅"
                subtitle="PC 연결 시 ADB 명령 및 자동 설치 허용"
                right={
                  <ToggleSwitch
                    checked={extra.usbDebugging}
                    onChange={() => updateExtra({ usbDebugging: !extra.usbDebugging })}
                    label="USB 디버깅 토글"
                  />
                }
              />
              <SettingRow
                title="무선 디버깅"
                subtitle="Wi-Fi를 통한 페어링 코드 ADB 연결"
                right={
                  <ToggleSwitch
                    checked={extra.wirelessDebugging}
                    onChange={() => updateExtra({ wirelessDebugging: !extra.wirelessDebugging })}
                    label="무선 디버깅 토글"
                  />
                }
              />
              <SettingRow
                title="하위 프로세스 제한 사용 안 함"
                subtitle="Android 12+ Phantom Process Killer(signal 9) 방지"
                right={
                  <ToggleSwitch
                    checked={extra.phantomProcessDisabled}
                    onChange={() =>
                      updateExtra({ phantomProcessDisabled: !extra.phantomProcessDisabled })
                    }
                    label="Phantom Process 해제 토글"
                    accent="emerald"
                  />
                }
              />
              <SettingRow
                title="충전 중 화면 켜짐 유지"
                subtitle="장시간 리눅스 설치/AI 다운로드 시 슬립 방지"
                right={
                  <ToggleSwitch
                    checked={extra.stayAwake}
                    onChange={() => updateExtra({ stayAwake: !extra.stayAwake })}
                    label="화면 켜짐 유지"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="그래픽 및 성능">
              <SettingRow
                title="Termux:X11 Wayland 표시"
                subtitle="외부 그래픽 데스크톱 세션 출력"
                right={
                  <ToggleSwitch
                    checked={systemState.waylandDisplay}
                    onChange={() => onUpdateState({ waylandDisplay: !systemState.waylandDisplay })}
                    label="Wayland 출력 토글"
                  />
                }
              />
              <SettingRow
                title="Vulkan / Turnip GPU 가속"
                subtitle="Adreno/Mali 기반 LLM 및 3D 그래픽 가속"
                right={
                  <ToggleSwitch
                    checked={extra.gpuAccelVulkan}
                    onChange={() => updateExtra({ gpuAccelVulkan: !extra.gpuAccelVulkan })}
                    label="Vulkan 가속 토글"
                  />
                }
              />
              <SettingRow
                title="현재 주사율 표시"
                subtitle="화면 모서리에 현재 Hz 오버레이 표시"
                right={
                  <ToggleSwitch
                    checked={extra.showRefreshRate}
                    onChange={() => updateExtra({ showRefreshRate: !extra.showRefreshRate })}
                    label="주사율 오버레이"
                  />
                }
              />
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">창 애니메이션 배율</div>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {(['0x', '0.5x', '1x'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateExtra({ animScale: s })}
                      className={`min-h-[34px] flex-1 rounded-lg text-xs font-medium tabular-nums ${
                        extra.animScale === s
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                          : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {s === '0x' ? '끄기' : `${s}`}
                    </button>
                  ))}
                </div>
              </div>
            </SectionGroup>
          </>
        );

      case 'about':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                <Cpu className="h-6 w-6" />
              </div>
              <input
                type="text"
                value={extra.deviceName}
                onChange={(e) => updateExtra({ deviceName: e.target.value })}
                aria-label="기기 이름"
                className="mx-auto block w-48 rounded-lg border border-transparent bg-transparent text-center text-sm font-bold hover:border-slate-200 focus:border-blue-500 focus:bg-stone-50 focus:outline-none dark:hover:border-zinc-700 dark:focus:bg-zinc-950"
              />
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                {DISTRO_LABELS[systemState.distro].name} · ARM64
              </div>
            </div>

            <SectionGroup label="소프트웨어 및 하드웨어 정보">
              <SettingRow title="모델명" subtitle="LinOS-ARM64-Mobile" />
              <SettingRow title="Android / OS 버전" subtitle="Android 15 (API 35) · LinOS 1.0" />
              <SettingRow title="보안 패치 수준" subtitle="2026년 12월 5일" />
              <SettingRow title="호스트 이름" subtitle={`${systemState.username}@${systemState.hostname}`} />
              <SettingRow title="IP 주소" subtitle={systemState.wifiEnabled ? '192.168.0.24' : '연결 안 됨'} />
              <SettingRow
                title="메모리 (통합 VRAM)"
                subtitle={`물리 ${memPlan.physicalRamGb}GB · AI 풀 최대 ${memPlan.targetTotalGb}GB`}
              />
              <SettingRow title="커널 버전" subtitle="6.6.32-linos-arm64 #1 SMP PREEMPT" />
              <SettingRow
                title="빌드 번호"
                subtitle="LINOS.20261219.ARM64 (7번 눌러 개발자 옵션 열기)"
                onClick={handleBuildNumberTap}
              />
            </SectionGroup>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`os-scroll relative h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 ${fontScaleClass} ${
        extra.highContrast ? 'contrast-125' : ''
      } ${extra.grayscale ? 'grayscale' : ''}`}
    >
      {extra.showRefreshRate && (
        <div className="pointer-events-none sticky top-1 z-20 mb-1 flex justify-end">
          <span className="rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-lime-400 tabular-nums">
            {effectiveRefreshRate}Hz
          </span>
        </div>
      )}

      {page === 'root' ? (
        <>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">설정</h2>
            <button
              type="button"
              onClick={() => setPage('about')}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
              aria-label="휴대전화 정보 열기"
            >
              {systemState.username.slice(0, 1).toUpperCase()}
            </button>
          </div>

          {/* Android-style Search Bar */}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="설정 검색 (예: 블루라이트, 알람, 캐시, VRAM, 개발자)"
              className="min-h-[42px] w-full rounded-full border border-slate-200 bg-white pr-9 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                aria-label="검색어 지우기"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Device / Account Banner */}
          {!query && (
            <button
              type="button"
              onClick={() => setPage('about')}
              className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 text-left transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800/60"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                <Lock className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold">
                  {extra.deviceName} · {systemState.username}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                  {DISTRO_LABELS[systemState.distro].name} · 통합 VRAM {memPlan.targetTotalGb}GB · Android 15
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}

          {/* Grouped Android Settings Categories */}
          {([1, 2, 3, 4] as const).map((groupNum) => {
            const items = filteredCategories.filter((c) => c.group === groupNum);
            if (items.length === 0) return null;
            return (
              <div
                key={groupNum}
                className="mb-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPage(item.id)}
                      className="flex min-h-[58px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-zinc-800/50 dark:active:bg-zinc-800"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.badgeClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-semibold leading-tight">
                          {item.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-zinc-400">
                          {item.subtitle}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            );
          })}

          {filteredCategories.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
              “{query}”에 해당하는 설정 항목이 없습니다.
            </div>
          )}

          {!query && (
            <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              {extra.airplaneMode && <Plane className="h-3 w-3 text-amber-500" />}
              <span>
                {extra.airplaneMode
                  ? '비행기 모드 켜짐 · 설정 자동 저장됨'
                  : '모든 변경 사항이 기기에 자동 저장됩니다'}
              </span>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-4 -mt-3 mb-3 flex items-center gap-2 border-b border-slate-200/80 bg-stone-50/95 px-3 py-2.5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95">
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                setPage(page === 'developer' || page === 'keyboard' ? 'system' : 'root');
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
              aria-label="뒤로 가기"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="truncate text-[15px] font-bold tracking-tight">
              {pageTitleMap[page]}
            </h2>
          </div>

          {renderSubPage()}
        </>
      )}

      {toast && (
        <div className="pointer-events-none sticky bottom-2 left-0 right-0 mt-3 flex justify-center">
          <div className="rounded-full bg-slate-900/92 px-3.5 py-2 text-[11px] font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
};
