using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Hubs;

/// <summary>
/// SignalR-хаб сигнализации голосовых комнат (кто в каком канале сидит, у кого включён микрофон, камера или стрим экрана).
/// Работает строго через IServiceScopeFactory без долгоживущего DbContext.
/// </summary>
[Authorize]
public sealed class VoiceHub(
    IServiceScopeFactory scopeFactory,
    VoicePresenceTracker voicePresence) : Hub<IVoiceClient>
{
    public static string VoiceServerGroup(Guid serverId) => $"voice-server:{serverId}";

    public async Task<string> PingAsync()
    {
        var ct = Context.ConnectionAborted;
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();
        var canConnect = await db.Database.CanConnectAsync(ct);
        return canConnect ? "pong" : "db-unavailable";
    }

    public override async Task OnConnectedAsync()
    {
        if (Context.User?.TryGetUserId(out var userId) == true)
        {
            var ct = Context.ConnectionAborted;
            await using var scope = scopeFactory.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();

            var serverIds = await db.ServerMembers
                .AsNoTracking()
                .Where(m => m.UserId == userId)
                .Select(m => m.ServerId)
                .ToListAsync(ct);

            foreach (var serverId in serverIds)
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, VoiceServerGroup(serverId), ct);
                await Clients.Caller.VoicePresenceUpdated(voicePresence.GetServerPresence(serverId));
            }
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var previousServerId = voicePresence.RemoveConnection(Context.ConnectionId);
        if (previousServerId is Guid serverId)
        {
            await Clients.Group(VoiceServerGroup(serverId))
                .VoicePresenceUpdated(voicePresence.GetServerPresence(serverId));
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task JoinServerVoiceWatchAsync(Guid serverId)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();

        var isMember = await db.ServerMembers
            .AsNoTracking()
            .AnyAsync(m => m.ServerId == serverId && m.UserId == userId, ct);

        if (!isMember)
        {
            throw new HubException("Нет доступа к серверу.");
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, VoiceServerGroup(serverId), ct);
        await Clients.Caller.VoicePresenceUpdated(voicePresence.GetServerPresence(serverId));
    }

    public async Task JoinOrUpdateVoiceChannelAsync(UpdateVoiceStateRequest request)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();

        var channel = await db.Channels
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.ChannelId, ct)
            ?? throw new HubException("Голосовая комната не найдена.");

        if (channel.Kind != ChannelKinds.Voice)
        {
            throw new HubException("Эта комната не является голосовой.");
        }

        var member = await db.ServerMembers
            .AsNoTracking()
            .Where(m => m.ServerId == channel.ServerId && m.UserId == userId)
            .Select(m => m.User)
            .FirstOrDefaultAsync(ct)
            ?? throw new HubException("Вы не являетесь участником этого сервера.");

        var state = new VoiceParticipantStateDto(
            UserId: userId,
            ServerId: channel.ServerId,
            ChannelId: channel.Id,
            DisplayName: member!.DisplayName,
            Username: member.Username,
            AvatarUrl: member.AvatarUrl,
            AccentColor: member.AccentColor,
            IsMuted: request.IsMuted,
            IsDeafened: request.IsDeafened,
            IsCameraOn: request.IsCameraOn,
            IsScreenSharing: request.IsScreenSharing,
            JoinedAtUtc: DateTimeOffset.UtcNow);

        var prevOtherServerId = voicePresence.UpsertConnectionState(Context.ConnectionId, state);
        if (prevOtherServerId is Guid oldServerId)
        {
            await Clients.Group(VoiceServerGroup(oldServerId))
                .VoicePresenceUpdated(voicePresence.GetServerPresence(oldServerId));
        }

        await Clients.Group(VoiceServerGroup(channel.ServerId))
            .VoicePresenceUpdated(voicePresence.GetServerPresence(channel.ServerId));
    }

    public async Task LeaveVoiceChannelAsync()
    {
        var previousServerId = voicePresence.RemoveConnection(Context.ConnectionId);
        if (previousServerId is Guid serverId)
        {
            await Clients.Group(VoiceServerGroup(serverId))
                .VoicePresenceUpdated(voicePresence.GetServerPresence(serverId));
        }
    }

    private Guid GetRequiredUserId() =>
        Context.User?.TryGetUserId(out var id) == true
            ? id
            : throw new HubException("Требуется авторизация.");
}
