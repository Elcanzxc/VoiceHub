using VoiceHub.Server.Contracts;

namespace VoiceHub.Server.Hubs;

/// <summary>
/// События состояния голосовых комнат, рассылаемые сервером всем участникам сервера.
/// </summary>
public interface IVoiceClient
{
    Task VoicePresenceUpdated(ServerVoicePresenceDto payload);
}
