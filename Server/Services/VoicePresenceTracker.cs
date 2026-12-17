using VoiceHub.Server.Contracts;

namespace VoiceHub.Server.Services;

/// <summary>
/// Потокобезопасный трекер присутствия участников в голосовых комнатах (для предпросмотра комнат и мини-аватарок до входа).
/// </summary>
public sealed class VoicePresenceTracker
{
    private readonly Lock _sync = new();
    private readonly Dictionary<string, VoiceParticipantStateDto> _byConnection = [];

    public Guid? UpsertConnectionState(string connectionId, VoiceParticipantStateDto nextState)
    {
        lock (_sync)
        {
            Guid? previousServerId = null;
            if (_byConnection.TryGetValue(connectionId, out var prev))
            {
                previousServerId = prev.ServerId;
                nextState = prev.ChannelId == nextState.ChannelId
                    ? nextState with { JoinedAtUtc = prev.JoinedAtUtc }
                    : nextState;
            }

            // Удаляем старые сессии этого же пользователя, чтобы он не числился в двух комнатах одновременно.
            var duplicateKeys = _byConnection
                .Where(kvp => kvp.Key != connectionId && kvp.Value.UserId == nextState.UserId)
                .Select(kvp => kvp.Key)
                .ToList();

            foreach (var key in duplicateKeys)
            {
                _byConnection.Remove(key);
            }

            _byConnection[connectionId] = nextState;
            return previousServerId != nextState.ServerId ? previousServerId : null;
        }
    }

    public Guid? RemoveConnection(string connectionId)
    {
        lock (_sync)
        {
            if (!_byConnection.Remove(connectionId, out var removed))
            {
                return null;
            }

            return removed.ServerId;
        }
    }

    public void RemoveChannelParticipants(Guid channelId)
    {
        lock (_sync)
        {
            var keys = _byConnection
                .Where(kvp => kvp.Value.ChannelId == channelId)
                .Select(kvp => kvp.Key)
                .ToList();

            foreach (var key in keys)
            {
                _byConnection.Remove(key);
            }
        }
    }

    public ServerVoicePresenceDto GetServerPresence(Guid serverId)
    {
        lock (_sync)
        {
            var list = _byConnection.Values
                .Where(p => p.ServerId == serverId)
                .GroupBy(p => p.UserId)
                .Select(g => g.OrderByDescending(x => x.JoinedAtUtc).First())
                .OrderBy(p => p.JoinedAtUtc)
                .ToList();

            return new ServerVoicePresenceDto(serverId, list);
        }
    }
}
