export type Direction = 'up'|'down'|'left'|'right';
export type Button = Direction|'a'|'b'|'l'|'r'|'start'|'select';
export interface Settings {
  skin: 'purple'|'clear'|'ice'|'pearl'|'black';
  glass: number;
  frost: number;
  display: 'lcd'|'hd';
  motion: boolean;
  volume: number;
  muted: boolean;
}
export interface Input {
  key: Button;
  down: boolean;
  source: string;
  pressed: Button[];
}
export interface GbaMaskElement extends HTMLElement {
  readonly screen: Element;
  readonly settings: Settings;
  readonly pressed: Button[];
  readonly storageKey: string;
  readonly battery: number;
  readonly suspended: boolean;
  readonly zoomed: boolean;
  isDown(key: Button): boolean;
  setInput(source: string,key: Button|null): void;
  releaseAll(): void;
  indicate(key: Direction|null): void;
  configure(changes: Partial<Settings>): void;
  openHelp(): void;
  openSettings(): void;
  setBattery(percent: number): void;
  setPower(state: 'on'|'warning'|'off'): void;
  setZoom(zoom: boolean): void;
  notify(message: string,ms?: number): void;
}
declare global {
  interface HTMLElementTagNameMap {
    'gba-mask': GbaMaskElement;
  }
  interface HTMLElementEventMap {
    'gba-input': CustomEvent<Input>;
    'gba-settings': CustomEvent<Settings>;
    'gba-pause': CustomEvent<{reason:string}>;
    'gba-resume': CustomEvent<{reason:string}>;
    'gba-zoom': CustomEvent<{zoomed:boolean}>;
  }
}
