export type AppId =
  | 'vm'
  | 'localai'
  | 'firefox'
  | 'playstore'
  | 'apk'
  | 'terminal'
  | 'files'
  | 'packages'
  | 'editor'
  | 'monitor'
  | 'installer'
  | 'docs'
  | 'settings';

export type DistroId = 'ubuntu' | 'debian' | 'arch' | 'alpine';
export type InstallMethodId = 'proot' | 'chroot' | 'postmarket';
export type DesktopEnvId = 'cupertino-xfce' | 'phosh-ios' | 'hyprland-mobile';

export interface VfsNode {
  type: 'dir' | 'file';
  name: string;
  permissions: string;
  owner: string;
  updatedAt: string;
  size: number;
  content?: string;
  children?: Record<string, VfsNode>;
}

export interface LinuxPackage {
  id: string;
  name: string;
  category: 'shell' | 'dev' | 'system' | 'media' | 'compat';
  version: string;
  sizeMb: number;
  summary: string;
  commandExample: string;
  installed: boolean;
  accentColor: string;
  source?: string;
  featured?: boolean;
  verified?: boolean;
}

export type IconPackId = 'ios-vibrant' | 'titanium-dark' | 'mono-minimal' | 'nordic-pastel';
export type IconShapeId = 'squircle' | 'circle' | 'rounded' | 'teardrop';

export interface InstalledShortcut {
  id: string;
  name: string;
  kind: 'pkg' | 'apk' | 'play' | 'wine' | 'cli';
  accentColor: string;
  command?: string;
  subtitle?: string;
  targetApp?: AppId;
}

export interface LocalLlmModel {
  id: string;
  repoId: string;
  filename: string;
  displayName: string;
  sizeGb: number;
  quant: string;
  downloadUrl: string;
  addedAt: string;
}

export interface WallpaperOption {
  id: string;
  name: string;
  subtitle: string;
  src: string;
  tone: 'dark' | 'light';
}

export interface SystemState {
  isLocked: boolean;
  activeApp: AppId | null;
  recentApps: AppId[];
  wallpaperId: string;
  darkMode: boolean;
  iconPack: IconPackId;
  iconShape: IconShapeId;
  wifiEnabled: boolean;
  sshEnabled: boolean;
  waylandDisplay: boolean;
  brightness: number;
  volume: number;
  username: string;
  hostname: string;
  distro: DistroId;
  androidStorageMounted: boolean;
  installMethod: InstallMethodId;
  desktopEnv: DesktopEnvId;
  physicalRamGb: number;
  unifiedVramGb: number;
}

export interface TerminalEntry {
  id: string;
  type: 'input' | 'output' | 'error' | 'info';
  prompt?: string;
  text: string;
}
