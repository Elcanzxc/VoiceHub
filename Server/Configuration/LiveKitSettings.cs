namespace VoiceHub.Server.Configuration;

/// <summary>
/// Настройки подключения к медиа-серверу LiveKit SFU (локальный Docker или облачный VPS).
/// </summary>
public sealed class LiveKitSettings
{
    public const string SectionName = "LiveKit";

    public string WsUrl { get; init; } = "ws://localhost:7880";

    public string ApiKey { get; init; } = "voicehub_dev_key";

    public string ApiSecret { get; init; } = "voicehub_dev_secret_key_minimum_32_chars_long";
}
