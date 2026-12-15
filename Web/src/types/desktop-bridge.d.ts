/**
 * Типизация нативного C#-моста WinUI 3 + WebView2 (DesktopBridgeService).
 * Пополняется синхронно с методами Desktop/Bridge/DesktopBridgeService.cs.
 */

export type DesktopBridgeCommand =
  | {
      readonly type: "setWindowTitle";
      readonly title: string;
    }
  | {
      readonly type: "openExternalUrl";
      readonly url: string;
    }
  | {
      readonly type: "activateWindow";
    };

export interface DesktopShellInfo {
  readonly isDesktopShell: boolean;
  readonly appName: string;
  readonly appVersion: string;
}

export interface DesktopBridge {
  getAppInfo(): Promise<DesktopShellInfo>;
  setWindowTitle(title: string): void;
  openExternalUrl(url: string): void;
  activateWindow(): void;
}

export interface ChromeWebViewBridge {
  postMessage?(message: string): void;
}

declare global {
  interface Window {
    readonly __VOICEHUB_DESKTOP__?: DesktopShellInfo;
    readonly desktopBridge?: DesktopBridge;
    readonly chrome?: {
      readonly webview?: ChromeWebViewBridge;
    };
  }
}

export {};
