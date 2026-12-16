using VoiceHub.Server.Contracts;

namespace VoiceHub.Server.Hubs;

/// <summary>
/// Строго типизированные события реального времени, которые ChatHub отправляет клиентам.
/// </summary>
public interface IChatClient
{
    Task MessageReceived(ChatMessageDto message);

    Task MessageUpdated(ChatMessageDto message);

    Task MessageDeleted(MessageDeletedEventDto payload);

    Task UserTyping(TypingEventDto payload);

    Task PresenceUpdated(PresenceSnapshotDto payload);

    Task WorkspaceChanged(WorkspaceChangedEventDto payload);
}
