// Ponte com a camada nativa (Tauri). No navegador, vira um conjunto de
// no-ops para permitir desenvolvimento e testes visuais sem o app desktop.
import type { SaveStore } from '@/persistence/store';
import { LocalStorageStore, TauriSqliteStore } from '@/persistence/store';
import type { WindowLayout } from './layout';

export interface MonitorInfo {
  index: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  work_x: number;
  work_y: number;
  work_width: number;
  work_height: number;
  scale_factor: number;
  primary: boolean;
}

export interface Placement { x: number; y: number; width: number; height: number; monitor: number }
export interface CursorProbe { x: number; y: number; inside: boolean }

type Unlisten = () => void;

export interface DesktopBridge {
  readonly native: boolean;
  placeWindow(layout: WindowLayout, monitor: number | null, anchor: [number, number] | null): Promise<Placement | null>;
  listMonitors(): Promise<MonitorInfo[]>;
  setClickThrough(on: boolean): Promise<void>;
  setCaptureAll(on: boolean): Promise<void>;
  startDrag(): Promise<void>;
  anchor(): Promise<[number, number] | null>;
  setAlwaysOnTop(on: boolean): Promise<void>;
  setShowInTaskbar(on: boolean): Promise<void>;
  minimize(): Promise<void>;
  hideFor(minutes: number): Promise<void>;
  show(): Promise<void>;
  exit(): Promise<void>;
  on<T>(event: 'cursor' | 'quit-requested' | 'reset-position' | 'always-on-top' | 'visibility', cb: (payload: T) => void): Promise<Unlisten>;
  onMoved(cb: () => void): Promise<Unlisten>;
  saveStore(): SaveStore;
}

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

class BrowserBridge implements DesktopBridge {
  readonly native = false;
  async placeWindow() { return null; }
  async listMonitors() { return []; }
  async setClickThrough() {}
  async setCaptureAll() {}
  async startDrag() {}
  async anchor() { return null; }
  async setAlwaysOnTop() {}
  async setShowInTaskbar() {}
  async minimize() {}
  async hideFor() {}
  async show() {}
  async exit() {}
  async on() { return () => {}; }
  async onMoved() { return () => {}; }
  saveStore() { return new LocalStorageStore(); }
}

class TauriBridge implements DesktopBridge {
  readonly native = true;
  private core = import('@tauri-apps/api/core');
  private ev = import('@tauri-apps/api/event');
  private win = import('@tauri-apps/api/window');

  private async invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
    return (await this.core).invoke<T>(cmd, args);
  }

  placeWindow(layout: WindowLayout, monitor: number | null, anchor: [number, number] | null) {
    return this.invoke<Placement>('place_window', { logicalWidth: layout.windowW, logicalHeight: layout.windowH, monitor, saved: anchor });
  }
  listMonitors() { return this.invoke<MonitorInfo[]>('list_monitors'); }
  setClickThrough(on: boolean) { return this.invoke<void>('set_click_through', { enabled: on }); }
  setCaptureAll(on: boolean) { return this.invoke<void>('set_capture_all', { enabled: on }); }
  startDrag() { return this.invoke<void>('start_drag'); }
  anchor() { return this.invoke<[number, number]>('window_anchor'); }
  setAlwaysOnTop(on: boolean) { return this.invoke<void>('set_always_on_top', { enabled: on }); }
  setShowInTaskbar(on: boolean) { return this.invoke<void>('set_show_in_taskbar', { enabled: on }); }
  minimize() { return this.invoke<void>('minimize_window'); }
  hideFor(minutes: number) { return this.invoke<void>('hide_for', { minutes }); }
  show() { return this.invoke<void>('show_window'); }
  exit() { return this.invoke<void>('app_exit'); }
  async on<T>(event: string, cb: (p: T) => void) {
    return (await this.ev).listen<T>(`soulbar://${event}`, (e) => cb(e.payload));
  }
  async onMoved(cb: () => void) {
    const w = (await this.win).getCurrentWindow();
    return w.onMoved(() => cb());
  }
  saveStore() {
    return new TauriSqliteStore((cmd, args) => this.invoke(cmd, args));
  }
}

export function createBridge(): DesktopBridge {
  return isTauri() ? new TauriBridge() : new BrowserBridge();
}
