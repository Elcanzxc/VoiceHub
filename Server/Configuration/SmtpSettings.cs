namespace VoiceHub.Server.Configuration;

/// <summary>
/// Настройки SMTP-отправки 6-значных кодов подтверждения почты.
/// Если Host не задан, в Development-режиме сервер логирует код в консоль для удобного локального теста.
/// </summary>
public sealed class SmtpSettings
{
    public const string SectionName = "Smtp";

    public string Host { get; init; } = string.Empty;

    public int Port { get; init; } = 587;

    public bool EnableSsl { get; init; } = true;

    public string Username { get; init; } = string.Empty;

    public string Password { get; init; } = string.Empty;

    public string FromEmail { get; init; } = string.Empty;

    public string FromName { get; init; } = "VoiceHub";

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(Host) && !string.IsNullOrWhiteSpace(FromEmail);
}
