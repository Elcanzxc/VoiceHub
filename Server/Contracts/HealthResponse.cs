namespace VoiceHub.Server.Contracts;

/// <summary>
/// Базовый ответ проверки состояния сервера.
/// </summary>
public sealed record HealthResponse(
    string Status,
    string Service,
    DateTimeOffset TimestampUtc);
