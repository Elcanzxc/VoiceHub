using System.Text.Json;
using Microsoft.UI.Xaml;
using Microsoft.Web.WebView2.Core;
using Windows.System;

namespace VoiceHub.Desktop.Bridge;

/// <summary>
/// Безопасный мост между нативной оболочкой WinUI 3 и фронтендом внутри WebView2.
/// Инжектирует маркер нативного клиента до загрузки скриптов страницы и принимает команды через WebMessageReceived.
/// </summary>
public static class DesktopBridgeService
{
    public static async Task AttachAsync(CoreWebView2 webView, Window window)
    {
        var appNameJson = JsonSerializer.Serialize(BrandConstants.AppName);
        var appVersionJson = JsonSerializer.Serialize(BrandConstants.AppVersion);

        var initScript = $$"""
            (() => {
              const shellInfo = Object.freeze({
                isDesktopShell: true,
                appName: {{appNameJson}},
                appVersion: {{appVersionJson}}
              });

              const sendBridgeCommand = (payload) => {
                if (window.chrome && window.chrome.webview) {
                  window.chrome.webview.postMessage(JSON.stringify(payload));
                }
              };

              Object.defineProperty(window, "__VOICEHUB_DESKTOP__", {
                value: shellInfo,
                writable: false,
                configurable: false,
                enumerable: false
              });

              Object.defineProperty(window, "desktopBridge", {
                value: Object.freeze({
                  getAppInfo: () => Promise.resolve(shellInfo),
                  setWindowTitle: (title) => {
                    sendBridgeCommand({
                      type: "setWindowTitle",
                      title: String(title || "")
                    });
                  },
                  openExternalUrl: (url) => {
                    sendBridgeCommand({
                      type: "openExternalUrl",
                      url: String(url || "")
                    });
                  },
                  activateWindow: () => {
                    sendBridgeCommand({
                      type: "activateWindow"
                    });
                  }
                }),
                writable: false,
                configurable: false,
                enumerable: false
              });
            })();
            """;

        await webView.AddScriptToExecuteOnDocumentCreatedAsync(initScript);

        webView.WebMessageReceived += (_, args) => HandleWebMessage(args, window);
    }

    private static void HandleWebMessage(CoreWebView2WebMessageReceivedEventArgs args, Window window)
    {
        try
        {
            var rawJson = args.TryGetWebMessageAsString();
            if (string.IsNullOrWhiteSpace(rawJson))
            {
                return;
            }

            using var doc = JsonDocument.Parse(rawJson);
            var root = doc.RootElement;

            if (!root.TryGetProperty("type", out var typeProp))
            {
                return;
            }

            switch (typeProp.GetString())
            {
                case "setWindowTitle" when root.TryGetProperty("title", out var titleProp):
                {
                    var subTitle = titleProp.GetString()?.Trim();
                    window.Title = string.IsNullOrWhiteSpace(subTitle)
                        ? BrandConstants.AppName
                        : $"{BrandConstants.AppName} — {subTitle}";
                    break;
                }

                case "openExternalUrl" when root.TryGetProperty("url", out var urlProp):
                {
                    var rawUrl = urlProp.GetString();
                    if (Uri.TryCreate(rawUrl, UriKind.Absolute, out var uri)
                        && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp))
                    {
                        _ = Launcher.LaunchUriAsync(uri);
                    }
                    break;
                }

                case "activateWindow":
                {
                    window.DispatcherQueue.TryEnqueue(() => window.Activate());
                    break;
                }
            }
        }
        catch (JsonException)
        {
            // Игнорируем некорректные сообщения моста, чтобы не падал UI-поток.
        }
        catch (ArgumentException)
        {
            // TryGetWebMessageAsString может бросить исключение при нестроковом сообщении.
        }
    }
}
