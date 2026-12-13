using Microsoft.UI.Xaml;
using Microsoft.Web.WebView2.Core;

namespace VoiceHub.Desktop;

/// <summary>
/// Главное окно клиента с полноэкранным WebView2 и разрешениями медиапотоков.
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
        RootWebView.Loaded += OnRootWebViewLoaded;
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
