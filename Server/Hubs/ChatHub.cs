using Microsoft.AspNetCore.SignalR;
using VoiceHub.Server.Data;

namespace VoiceHub.Server.Hubs;

/// <summary>
/// SignalR-хаб текстовых каналов и событий чата реального времени.
/// Доступ к БД выполняется строго через <see cref="IServiceScopeFactory"/> (ADR-005).
/// </summary>
public sealed class ChatHub(IServiceScopeFactory scopeFactory) : Hub
{
    public async Task<string> PingAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();
        _ = await db.Database.CanConnectAsync();
        return "pong";
    }
}
