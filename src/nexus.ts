import { requireNativeModule } from 'expo-modules-core';

export type GameApp = {
  pkg: string;
  name: string;
  isGame: boolean;
  icon: string;
};

export type MemoryInfo = {
  total: number;
  available: number;
  low: boolean;
};

export type BatteryInfo = {
  level: number | null;
  temperature: number | null;
};

export type DisplayInfo = {
  current: number;
  supported: number[];
};

export type CpuInfo = { ghz: number | null };
export type ThermalInfo = { celsius: number | null; source: string };

export type NexusNative = {
  getDeviceInfo(): Promise<{ model: string; soc: string; android: string }>;
  getMemoryInfo(): Promise<MemoryInfo>;
  getBatteryInfo(): Promise<BatteryInfo>;
  getDisplayModes(): Promise<DisplayInfo>;
  getCpuInfo(): Promise<CpuInfo>;
  getThermalInfo(): Promise<ThermalInfo>;
  setPreferredRefreshRate(hz: number): Promise<void>;
  getLaunchableApps(): Promise<GameApp[]>;
  prepareForGame(): Promise<MemoryInfo>;
  launchGame(pkg: string): Promise<void>;
  canDrawOverlays(): Promise<boolean>;
  requestOverlayPermission(): Promise<boolean>;
  startHudOverlay(): Promise<boolean>;
  stopHudOverlay(): Promise<void>;
  openAppManagementSettings(): Promise<void>;
};

export const nexus = requireNativeModule<NexusNative>('NexusAndroid');

export const C = {
  bg: '#08090D',
  surface: '#10131A',
  card: '#151922',
  card2: '#1B202B',
  line: '#292F3B',
  red: '#FF264A',
  redSoft: '#4A1724',
  text: '#F4F5F7',
  dim: '#858C9A',
  green: '#63D6A5',
  amber: '#F0B75B',
};
