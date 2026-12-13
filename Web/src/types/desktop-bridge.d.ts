/**
 * Типизация нативного C#-моста WinUI 3 + WebView2 (AddHostObjectToScript).
 * Пополняется синхронно с методами DesktopBridge в Desktop/.
 */

export interface DesktopBridge {
  getAppVersion?(): Promise<string>;
}

export interface WebView2HostObjects {
  desktopBridge?: DesktopBridge;
}

export interface ChromeWebViewBridge {
  hostObjects?: WebView2HostObjects;
  postMessage?(message: unknown): void;
}

declare global {
  interface Window {
    chrome?: {
      webview?: ChromeWebViewBridge;
    };
  }
}

export {};
