namespace VoiceHub.Server.Services;

/// <summary>
/// Потокобезопасный реестр активных SignalR-подключений для отслеживания реального онлайн-статуса пользователей.
/// </summary>
public sealed class PresenceTracker
{
    private readonly Lock _sync = new();
    private readonly Dictionary<Guid, HashSet<string>> _connectionsByUser = [];

    public bool AddConnection(Guid userId, string connectionId)
    {
        lock (_sync)
        {
            if (!_connectionsByUser.TryGetValue(userId, out var set))
            {
                set = [];
                _connectionsByUser[userId] = set;
            }

            var wasOffline = set.Count == 0;
            set.Add(connectionId);
            return wasOffline;
        }
    }

    public bool RemoveConnection(Guid userId, string connectionId)
    {
        lock (_sync)
        {
            if (!_connectionsByUser.TryGetValue(userId, out var set))
            {
                return false;
            }

            set.Remove(connectionId);
            if (set.Count > 0)
            {
                return false;
            }

            _connectionsByUser.Remove(userId);
            return true;
        }
    }

    public bool IsOnline(Guid userId)
    {
        lock (_sync)
        {
            return _connectionsByUser.TryGetValue(userId, out var set) && set.Count > 0;
        }
    }

    public IReadOnlyList<Guid> FilterOnlineUsers(IEnumerable<Guid> candidateUserIds)
    {
        lock (_sync)
        {
            var online = new List<Guid>();
            foreach (var id in candidateUserIds)
            {
                if (_connectionsByUser.TryGetValue(id, out var set) && set.Count > 0)
                {
                    online.Add(id);
                }
            }

            return online;
        }
    }
}
