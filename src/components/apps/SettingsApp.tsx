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
  Info,
  Lock,
  Moon,
  Palette,
  Plane,
  RotateCcw,
  Search,
  Shield,
  Smartphone,
  Sun,
  Terminal,
  Usb,
  Volume2,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { DISTRO_LABELS } from '../../data/installerScripts';
import { WALLPAPERS } from '../../data/packages';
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
  | 'developer'
  | 'about';

interface AndroidExtraSettings {
  mobileData: boolean;
  airplaneMode: boolean;
  hotspot: boolean;
  vpnEnabled: boolean;
  privateDns: 'auto' | 'adguard' | 'cloudflare' | 'off';
  selectedWifi: string;
  bluetoothEnabled: boolean;
  nfcEnabled: boolean;
  usbMode: 'mtp' | 'ptp' | 'adb' | 'charge';
  quickShare: boolean;
  autoBrightness: boolean;
  screenTimeout: '30s' | '1m' | '2m' | '5m' | '10m';
  refreshRate: 60 | 90 | 120;
  autoRotate: boolean;
  fontScale: 'small' | 'default' | 'large';
  ringVolume: number;
  notifVolume: number;
  dndEnabled: boolean;
  hapticsEnabled: boolean;
  touchSounds: boolean;
  appNotifs: boolean;
  lockNotifs: boolean;
  notifBadges: boolean;
  batterySaver: boolean;
  termuxUnrestricted: boolean;
  unknownSources: boolean;
  biometrics: boolean;
  screenLockType: 'none' | 'pin' | 'pattern';
  highContrast: boolean;
  largeText: boolean;
  reduceMotion: boolean;
  apkEngine: 'bridge' | 'waydroid';
  language: 'ko' | 'en';
  autoTimezone: boolean;
  devModeUnlocked: boolean;
  usbDebugging: boolean;
  wirelessDebugging: boolean;
  phantomProcessDisabled: boolean;
}

const DEFAULT_EXTRA: AndroidExtraSettings = {
  mobileData: true,
  airplaneMode: false,
  hotspot: false,
  vpnEnabled: false,
  privateDns: 'auto',
  selectedWifi: 'LinOS-5G',
  bluetoothEnabled: true,
  nfcEnabled: true,
  usbMode: 'adb',
  quickShare: true,
  autoBrightness: true,
  screenTimeout: '2m',
  refreshRate: 120,
  autoRotate: true,
  fontScale: 'default',
  ringVolume: 65,
  notifVolume: 70,
  dndEnabled: false,
  hapticsEnabled: true,
  touchSounds: false,
  appNotifs: true,
  lockNotifs: true,
  notifBadges: true,
  batterySaver: false,
  termuxUnrestricted: true,
  unknownSources: true,
  biometrics: true,
  screenLockType: 'pin',
  highContrast: false,
  largeText: false,
  reduceMotion: false,
  apkEngine: 'waydroid',
  language: 'ko',
  autoTimezone: true,
  devModeUnlocked: true,
  usbDebugging: true,
  wirelessDebugging: false,
  phantomProcessDisabled: true,
};

const STORAGE_KEY = 'linos_android_settings_v1';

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
}> = ({ checked, onChange, label, accent = 'blue' }) => {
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
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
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

export const SettingsApp: React.FC<SettingsAppProps> = ({
  systemState,
  onUpdateState,
  onResetOs,
  onOpenTouchpad,
  onOpenApp,
}) => {
  const [page, setPage] = useState<SettingsPage>('root');
  const [query, setQuery] = useState('');
  const [buildTaps, setBuildTaps] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [extra, setExtra] = useState<AndroidExtraSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return DEFAULT_EXTRA;
      return { ...DEFAULT_EXTRA, ...JSON.parse(saved) };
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

  const distros: DistroId[] = ['ubuntu', 'debian', 'arch', 'alpine'];

  const categories: CategoryItem[] = [
    {
      id: 'network',
      title: '네트워크 및 인터넷',
      subtitle: extra.airplaneMode
        ? '비행기 모드 켜짐'
        : systemState.wifiEnabled
          ? `Wi-Fi · ${extra.selectedWifi}`
          : extra.mobileData
            ? '모바일 데이터(5G)'
            : '오프라인',
      keywords: 'wifi 와이파이 데이터 5g 비행기 핫스팟 테더링 vpn dns 인터넷 네트워크',
      icon: Wifi,
      badgeClass: 'bg-blue-500 text-white',
      group: 1,
    },
    {
      id: 'devices',
      title: '연결된 기기',
      subtitle: `Bluetooth ${extra.bluetoothEnabled ? '켜짐' : '꺼짐'} · NFC ${extra.nfcEnabled ? '켜짐' : '꺼짐'}`,
      keywords: 'bluetooth 블루투스 nfc usb 연결 파일전송 mtp 빠른공유 기기',
      icon: Bluetooth,
      badgeClass: 'bg-emerald-500 text-white',
      group: 1,
    },
    {
      id: 'display',
      title: '디스플레이',
      subtitle: `${systemState.darkMode ? '다크 테마' : '라이트 테마'} · 밝기 ${systemState.brightness}% · ${extra.refreshRate}Hz`,
      keywords: '화면 밝기 다크모드 라이트모드 주사율 120hz 자동회전 글꼴 꺼짐 디스플레이',
      icon: Sun,
      badgeClass: 'bg-amber-500 text-white',
      group: 2,
    },
    {
      id: 'wallpaper',
      title: '배경화면 및 스타일',
      subtitle: `${ICON_PACKS.find((p) => p.id === systemState.iconPack)?.name ?? '아이콘 팩'} · ${ICON_SHAPES.find((s) => s.id === systemState.iconShape)?.name ?? '모양'}`,
      keywords: '배경화면 월페이퍼 아이콘팩 아이콘모양 테마 스타일',
      icon: Palette,
      badgeClass: 'bg-violet-500 text-white',
      group: 2,
    },
    {
      id: 'sound',
      title: '소리 및 진동',
      subtitle: extra.dndEnabled ? '방해 금지 모드 켜짐' : `미디어 ${systemState.volume}% · 진동 ${extra.hapticsEnabled ? '켜짐' : '꺼짐'}`,
      keywords: '소리 볼륨 음량 벨소리 알림 진동 햅틱 방해금지 터치소리',
      icon: Volume2,
      badgeClass: 'bg-sky-500 text-white',
      group: 2,
    },
    {
      id: 'notifications',
      title: '알림',
      subtitle: extra.appNotifs ? '모든 앱 알림 허용됨' : '알림 꺼짐',
      keywords: '알림 배지 잠금화면 기록 notification',
      icon: Bell,
      badgeClass: 'bg-rose-500 text-white',
      group: 2,
    },
    {
      id: 'apps',
      title: '앱',
      subtitle: `기본 브라우저 Firefox · 엔진 ${extra.apkEngine === 'waydroid' ? 'Waydroid' : 'Android 브리지'}`,
      keywords: '앱 apk firefox waydroid playstore 기본앱 권한 관리',
      icon: Smartphone,
      badgeClass: 'bg-orange-500 text-white',
      group: 3,
    },
    {
      id: 'battery',
      title: '배터리',
      subtitle: extra.batterySaver ? '절전 모드 켜짐 · 약 9시간 남음' : '86% · 약 14시간 남음 · Termux 제한 없음',
      keywords: '배터리 절전 충전 백그라운드 termux 제한없음 signal 9',
      icon: BatteryCharging,
      badgeClass: 'bg-teal-500 text-white',
      group: 3,
    },
    {
      id: 'storage',
      title: '저장공간 및 메모리 (AI VRAM)',
      subtitle: `통합 VRAM ${memPlan.targetTotalGb}GB · 저장공간 142GB / 512GB`,
      keywords: '저장공간 용량 메모리 ram zram swap 스왑 vram 60gb ai llm',
      icon: HardDrive,
      badgeClass: 'bg-indigo-500 text-white',
      group: 3,
    },
    {
      id: 'security',
      title: '보안 및 개인정보',
      subtitle: `화면 잠금(${extra.screenLockType === 'none' ? '없음' : extra.screenLockType.toUpperCase()}) · 알 수 없는 앱 ${extra.unknownSources ? '허용' : '차단'}`,
      keywords: '보안 개인정보 잠금 pin 지문 생체 출처 알수없는앱 apk 권한',
      icon: Shield,
      badgeClass: 'bg-cyan-600 text-white',
      group: 4,
    },
    {
      id: 'accessibility',
      title: '접근성',
      subtitle: `큰 글씨 ${extra.largeText ? '켜짐' : '꺼짐'} · 플로팅 터치패드`,
      keywords: '접근성 큰글씨 고대비 모션 터치패드 마우스',
      icon: Accessibility,
      badgeClass: 'bg-lime-600 text-white',
      group: 4,
    },
    {
      id: 'system',
      title: '시스템',
      subtitle: `${DISTRO_LABELS[systemState.distro].name} · ${extra.language === 'ko' ? '한국어' : 'English'} · 초기화`,
      keywords: '시스템 언어 시간 리눅스 배포판 ubuntu debian arch alpine ssh sdcard 초기화 개발자옵션',
      icon: Wrench,
      badgeClass: 'bg-slate-600 text-white',
      group: 4,
    },
    {
      id: 'about',
      title: '휴대전화 정보',
      subtitle: `LinOS Mobile 15 · ARM64 · 빌드 번호`,
      keywords: '정보 모델 버전 커널 안드로이드 빌드번호 개발자',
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
  }, [query, systemState, extra, memPlan]);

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
    developer: '개발자 옵션',
    about: '휴대전화 정보',
  };

  const renderSubPage = () => {
    switch (page) {
      case 'network':
        return (
          <>
            <SectionGroup>
              <SettingRow
                title="Wi-Fi"
                subtitle={
                  extra.airplaneMode
                    ? '비행기 모드에서는 사용할 수 없음'
                    : systemState.wifiEnabled
                      ? `${extra.selectedWifi}에 연결됨 · 5GHz`
                      : '꺼짐'
                }
                right={
                  <ToggleSwitch
                    checked={systemState.wifiEnabled && !extra.airplaneMode}
                    onChange={() =>
                      onUpdateState({ wifiEnabled: !systemState.wifiEnabled })
                    }
                    label="Wi-Fi 토글"
                  />
                }
              />
              {systemState.wifiEnabled && !extra.airplaneMode && (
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
                </div>
              )}
              <SettingRow
                title="모바일 데이터 (5G)"
                subtitle={extra.mobileData && !extra.airplaneMode ? 'SIM 1 · 자동 전환' : '꺼짐'}
                right={
                  <ToggleSwitch
                    checked={extra.mobileData && !extra.airplaneMode}
                    onChange={() => updateExtra({ mobileData: !extra.mobileData })}
                    label="모바일 데이터 토글"
                  />
                }
              />
              <SettingRow
                title="비행기 모드"
                subtitle="Wi-Fi, Bluetooth, 모바일 통신 차단"
                right={
                  <ToggleSwitch
                    checked={extra.airplaneMode}
                    onChange={() => {
                      const next = !extra.airplaneMode;
                      updateExtra({ airplaneMode: next });
                      if (next) onUpdateState({ wifiEnabled: false });
                    }}
                    label="비행기 모드 토글"
                    accent="amber"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="고급 연결">
              <SettingRow
                title="모바일 핫스팟 및 테더링"
                subtitle={extra.hotspot ? 'Wi-Fi 핫스팟 활성' : '사용 안 함'}
                right={
                  <ToggleSwitch
                    checked={extra.hotspot}
                    onChange={() => updateExtra({ hotspot: !extra.hotspot })}
                    label="핫스팟 토글"
                  />
                }
              />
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
              </div>
            </SectionGroup>
          </>
        );

      case 'devices':
        return (
          <>
            <SectionGroup>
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
                  <div className="mb-1 text-[11px] text-slate-500 dark:text-zinc-400">저장된 기기</div>
                  <div className="flex min-h-[38px] items-center justify-between">
                    <span>Galaxy Buds3 Pro</span>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400">연결됨</span>
                  </div>
                  <div className="flex min-h-[38px] items-center justify-between">
                    <span>Keychron K3 Max</span>
                    <span className="text-[11px] text-slate-400">페어링됨</span>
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
                subtitle="주변 안드로이드/리눅스 기기와 파일 전송"
                right={
                  <ToggleSwitch
                    checked={extra.quickShare}
                    onChange={() => updateExtra({ quickShare: !extra.quickShare })}
                    label="Quick Share 토글"
                  />
                }
              />
            </SectionGroup>

            <SectionGroup label="USB 연결 용도">
              {(
                [
                  ['mtp', '파일 전송 (MTP)', '사진·다운로드 폴더 공유'],
                  ['adb', 'USB 디버깅 / ADB 브리지', 'PC에서 LinOS 자동 설치용'],
                  ['ptp', '사진 전송 (PTP)', '카메라 이미지 가져오기'],
                  ['charge', '충전만 하기', '데이터 연결 차단'],
                ] as const
              ).map(([mode, title, sub]) => (
                <SettingRow
                  key={mode}
                  title={title}
                  subtitle={sub}
                  onClick={() => updateExtra({ usbMode: mode })}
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
            <SectionGroup label="밝기 및 테마">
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
            </SectionGroup>

            <SectionGroup label="화면 부드러움 및 크기">
              <div className="py-2.5">
                <div className="mb-2 text-[13px] font-medium">화면 주사율</div>
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
                  {([60, 90, 120] as const).map((hz) => (
                    <button
                      key={hz}
                      type="button"
                      onClick={() => updateExtra({ refreshRate: hz })}
                      className={`min-h-[36px] flex-1 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                        extra.refreshRate === hz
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
                title="화면 자동 회전"
                subtitle="기기를 가로로 돌리면 화면 자동 전환"
                right={
                  <ToggleSwitch
                    checked={extra.autoRotate}
                    onChange={() => updateExtra({ autoRotate: !extra.autoRotate })}
                    label="자동 회전 토글"
                  />
                }
              />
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

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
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
          </>
        );

      case 'sound':
        return (
          <>
            <SectionGroup label="음량 조절">
              <div className="py-3">
                <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium">
                  <span>미디어 볼륨</span>
                  <span className="tabular-nums text-xs text-slate-500">{systemState.volume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={systemState.volume}
                  onChange={(e) => onUpdateState({ volume: Number(e.target.value) })}
                  className="h-2 w-full accent-blue-600"
                  aria-label="미디어 볼륨"
                />
              </div>
              <div className="py-3">
                <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium">
                  <span>벨소리 볼륨</span>
                  <span className="tabular-nums text-xs text-slate-500">{extra.ringVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={extra.ringVolume}
                  onChange={(e) => updateExtra({ ringVolume: Number(e.target.value) })}
                  className="h-2 w-full accent-blue-600"
                  aria-label="벨소리 볼륨"
                />
              </div>
              <div className="py-3">
                <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium">
                  <span>알림 볼륨</span>
                  <span className="tabular-nums text-xs text-slate-500">{extra.notifVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={extra.notifVolume}
                  onChange={(e) => updateExtra({ notifVolume: Number(e.target.value) })}
                  className="h-2 w-full accent-blue-600"
                  aria-label="알림 볼륨"
                />
              </div>
            </SectionGroup>

            <SectionGroup label="모드 및 햅틱">
              <SettingRow
                title="방해 금지 모드"
                subtitle="허용된 알림 외 모든 소리·진동 음소거"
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
            </SectionGroup>
          </>
        );

      case 'notifications':
        return (
          <SectionGroup>
            <SettingRow
              title="앱 알림 허용"
              subtitle="모든 설치된 리눅스 및 안드로이드 앱 알림"
              right={
                <ToggleSwitch
                  checked={extra.appNotifs}
                  onChange={() => updateExtra({ appNotifs: !extra.appNotifs })}
                  label="앱 알림 토글"
                />
              }
            />
            <SettingRow
              title="잠금 화면 알림"
              subtitle="잠금 화면에서 메시지 미리보기 표시"
              right={
                <ToggleSwitch
                  checked={extra.lockNotifs}
                  onChange={() => updateExtra({ lockNotifs: !extra.lockNotifs })}
                  label="잠금 화면 알림 토글"
                />
              }
            />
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
          </SectionGroup>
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
                  onClick={() => updateExtra({ apkEngine: engine })}
                  right={
                    extra.apkEngine === engine ? (
                      <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    ) : undefined
                  }
                />
              ))}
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
                    현재 배터리
                  </div>
                  <div className="text-3xl font-bold tabular-nums tracking-tight">86%</div>
                </div>
                <div className="text-right text-[11px] text-slate-500 dark:text-zinc-400">
                  {extra.batterySaver ? '절전 모드 · 약 18시간 남음' : '일반 모드 · 약 14시간 남음'}
                </div>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                <div className="h-full w-[86%] rounded-full bg-emerald-500" />
              </div>
            </div>

            <SectionGroup label="배터리 최적화 및 Termux 보호">
              <SettingRow
                title="배터리 절약 모드"
                subtitle="백그라운드 동기화 및 화면 주사율 제한"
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
          </>
        );

      case 'storage':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-semibold">내부 저장공간 (UFS 4.0)</span>
                <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-zinc-400">
                  142 GB / 512 GB
                </span>
              </div>
              <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                <div className="h-full w-[14%] bg-blue-500" />
                <div className="h-full w-[8%] bg-violet-500" />
                <div className="h-full w-[6%] bg-emerald-500" />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-zinc-400">
                <span>시스템 · 리눅스 72GB</span>
                <span>AI 모델 · VRAM 스왑 {memPlan.diskRequiredGb}GB</span>
                <span>앱 · 기타 30GB</span>
              </div>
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

              <div className="mb-2.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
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
            </div>
          </>
        );

      case 'security':
        return (
          <SectionGroup>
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
                    onClick={() => updateExtra({ screenLockType: type })}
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

            <SectionGroup label="언어 · 시간 · 브리지">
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
                subtitle="Asia/Seoul (GMT+9)"
                right={
                  <ToggleSwitch
                    checked={extra.autoTimezone}
                    onChange={() => updateExtra({ autoTimezone: !extra.autoTimezone })}
                    label="자동 시간 토글"
                  />
                }
              />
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
                  subtitle="USB 디버깅 · 무선 디버깅 · Phantom Process 해제"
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

            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(STORAGE_KEY);
                setExtra(DEFAULT_EXTRA);
                onResetOs();
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>모든 설정 및 가상 파일시스템 초기화</span>
            </button>
          </>
        );

      case 'developer':
        return (
          <SectionGroup label="Android 개발자 및 리눅스 안정화">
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
          </SectionGroup>
        );

      case 'about':
        return (
          <>
            <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                <Cpu className="h-6 w-6" />
              </div>
              <div className="text-sm font-bold">LinOS Mobile</div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                {DISTRO_LABELS[systemState.distro].name} · ARM64
              </div>
            </div>

            <SectionGroup>
              <SettingRow title="모델명" subtitle="LinOS-ARM64-Mobile" />
              <SettingRow title="Android / OS 버전" subtitle="Android 15 (API 35) · LinOS 1.0" />
              <SettingRow title="호스트 이름" subtitle={`${systemState.username}@${systemState.hostname}`} />
              <SettingRow
                title="메모리 (통합 VRAM)"
                subtitle={`물리 ${memPlan.physicalRamGb}GB · AI 풀 최대 ${memPlan.targetTotalGb}GB`}
              />
              <SettingRow
                title="커널 버전"
                subtitle="6.6.32-linos-arm64 #1 SMP PREEMPT"
              />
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
      className={`os-scroll relative h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 ${
        extra.largeText ? 'text-[15px]' : ''
      } ${extra.highContrast ? 'contrast-125' : ''}`}
    >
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
              placeholder="설정 검색 (예: 와이파이, VRAM, 개발자, 아이콘)"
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
                <div className="truncate text-[13px] font-semibold">LinOS Mobile · {systemState.username}</div>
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
            <div className="mt-1 flex items-center justify-center gap-2 text-[11px] text-slate-400">
              <Plane className="h-3 w-3" />
              <span>
                {extra.airplaneMode ? '비행기 모드 켜짐' : 'Android 설정 레이아웃 · 자동 저장됨'}
              </span>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-4 -mt-3 mb-3 flex items-center gap-2 border-b border-slate-200/80 bg-stone-50/95 px-3 py-2.5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95">
            <button
              type="button"
              onClick={() => setPage(page === 'developer' ? 'system' : 'root')}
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
