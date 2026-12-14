/**
 * Типизация нативного C#-моста WinUI 3 + WebView2 (DesktopBridgeService).
 * Пополняется синхронно с методами Desktop/Bridge/DesktopBridgeService.cs.
 */

export type DesktopBridgeCommand = {
  readonly type: "setWindowTitle";
  readonly title: string;
};

export interface DesktopShellInfo {
  readonly isDesktopShell: boolean;
  readonly appName: string;
  readonly appVersion: string;
}

export interface DesktopBridge {
  getAppInfo(): Promise<DesktopShellInfo>;
  setWindowTitle(title: string): void;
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
