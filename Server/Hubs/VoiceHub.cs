using Microsoft.AspNetCore.SignalR;
using VoiceHub.Server.Data;

namespace VoiceHub.Server.Hubs;

/// <summary>
/// SignalR-хаб присутствия и состояния участников голосовых каналов.
/// Доступ к БД выполняется строго через <see cref="IServiceScopeFactory"/> (ADR-005).
/// </summary>
public sealed class VoiceHub(IServiceScopeFactory scopeFactory) : Hub
{
    public async Task<string> PingAsync()
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();
        _ = await db.Database.CanConnectAsync(Context.ConnectionAborted);
        return "pong";
    }
}
