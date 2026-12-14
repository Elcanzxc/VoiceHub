namespace VoiceHub.Server.Configuration;

/// <summary>
/// Строго типизированные настройки CORS для локальной разработки и клиентов.
/// </summary>
public sealed class CorsSettings
{
    public const string SectionName = "Cors";

    public string[] AllowedOrigins { get; init; } = ["http://localhost:3000"];
}
