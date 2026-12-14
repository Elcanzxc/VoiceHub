using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.Web.WebView2.Core;
using VoiceHub.Desktop.Bridge;

namespace VoiceHub.Desktop;

/// <summary>
/// Главное окно клиента с нативным кастомным заголовком Windows 11, полноэкранным WebView2 и DesktopBridge.
/// </summary>
public sealed partial class MainWindow : Window
{
#if DEBUG
    private const string DefaultFrontendUrl = "http://localhost:3000";
#else
    private const string DefaultFrontendUrl = "http://localhost:5000";
#endif

    private bool _isWebViewInitialized;

    public MainWindow()
    {
        InitializeComponent();

        Title = BrandConstants.AppName;
        TitleBarBrandText.Text = $"{BrandConstants.AppName} · {BrandConstants.Edition}";

        ExtendsContentIntoTitleBar = true;
        SetTitleBar(AppTitleBar);
        ConfigureTitleBarColors();

        RootWebView.Loaded += OnRootWebViewLoaded;
    }

    private void ConfigureTitleBarColors()
    {
        if (!AppWindowTitleBar.IsCustomizationSupported())
        {
            return;
        }

        var titleBar = AppWindow.TitleBar;
        titleBar.ButtonBackgroundColor = Colors.Transparent;
        titleBar.ButtonInactiveBackgroundColor = Colors.Transparent;
        titleBar.ButtonForegroundColor = ColorHelper.FromArgb(255, 224, 242, 254);
        titleBar.ButtonInactiveForegroundColor = ColorHelper.FromArgb(255, 148, 163, 184);
        titleBar.ButtonHoverBackgroundColor = ColorHelper.FromArgb(26, 255, 255, 255);
        titleBar.ButtonHoverForegroundColor = Colors.White;
        titleBar.ButtonPressedBackgroundColor = ColorHelper.FromArgb(42, 255, 255, 255);
        titleBar.ButtonPressedForegroundColor = Colors.White;
    }

    private async void OnRootWebViewLoaded(object sender, RoutedEventArgs e)
    {
        if (_isWebViewInitialized)
        {
            return;
        }

        _isWebViewInitialized = true;

        await RootWebView.EnsureCoreWebView2Async();

        RootWebView.CoreWebView2.PermissionRequested += OnPermissionRequested;
        RootWebView.CoreWebView2.ScreenCaptureStarting += OnScreenCaptureStarting;

        await DesktopBridgeService.AttachAsync(RootWebView.CoreWebView2, this);

        var targetUrl = Environment.GetEnvironmentVariable("VOICEHUB_URL");
        if (string.IsNullOrWhiteSpace(targetUrl))
        {
            targetUrl = DefaultFrontendUrl;
        }

        RootWebView.Source = new Uri(targetUrl);
    }

    private static void OnPermissionRequested(
        CoreWebView2 sender,
        CoreWebView2PermissionRequestedEventArgs args)
    {
        if (args.PermissionKind is CoreWebView2PermissionKind.Microphone
            or CoreWebView2PermissionKind.Camera
            or CoreWebView2PermissionKind.Autoplay
            or CoreWebView2PermissionKind.ClipboardRead
            or CoreWebView2PermissionKind.Notifications)
        {
            args.State = CoreWebView2PermissionState.Allow;
            args.Handled = true;
        }
    }

    private static void OnScreenCaptureStarting(
        CoreWebView2 sender,
        CoreWebView2ScreenCaptureStartingEventArgs args)
    {
        args.Cancel = false;
        args.Handled = true;
    }
}
