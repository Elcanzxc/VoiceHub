using Microsoft.UI.Xaml;

namespace VoiceHub.Desktop;

/// <summary>
/// Точка входа WinUI 3 десктопного клиента VoiceHub.
/// </summary>
public partial class App : Application
{
    private Window? _window;

    public App()
    {
        InitializeComponent();
    }

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        _window = new MainWindow();
        _window.Activate();
    }
}
