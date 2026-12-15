namespace VoiceHub.Server.Configuration;

/// <summary>
/// Настройки JWT-авторизации и входа через Google OAuth 2.0.
/// Секреты рекомендуется задавать в Server/appsettings.Local.json (игнорируется Git) или через переменные окружения.
/// </summary>
public sealed class AuthSettings
{
    public const string SectionName = "Auth";

    public string JwtIssuer { get; init; } = "VoiceHub.Server";

    public string JwtAudience { get; init; } = "VoiceHub.Desktop";

    public string JwtSecret { get; init; } = string.Empty;

    public int TokenLifetimeDays { get; init; } = 30;

    public GoogleOAuthSettings Google { get; init; } = new();
}

public sealed class GoogleOAuthSettings
{
    public string ClientId { get; init; } = string.Empty;

    public string ClientSecret { get; init; } = string.Empty;

    public string RedirectUri { get; init; } = "http://localhost:5000/api/auth/google/callback";

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(ClientId) && !string.IsNullOrWhiteSpace(ClientSecret);
}
