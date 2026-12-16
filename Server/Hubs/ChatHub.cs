using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Hubs;

/// <summary>
/// SignalR-шлюз живого чата и онлайн-статусов.
/// В соответствии с правилами стека использует исключительно IServiceScopeFactory для работы с SQLite.
/// </summary>
[Authorize]
public sealed class ChatHub(
    IServiceScopeFactory scopeFactory,
    PresenceTracker presenceTracker) : Hub<IChatClient>
{
    public static string ServerGroup(Guid serverId) => $"server:{serverId}";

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
            var becameOnline = presenceTracker.AddConnection(userId, Context.ConnectionId);

            await using var scope = scopeFactory.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();

            var serverIds = await db.ServerMembers
                .AsNoTracking()
                .Where(m => m.UserId == userId)
                .Select(m => m.ServerId)
                .ToListAsync(ct);

            foreach (var serverId in serverIds)
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, ServerGroup(serverId), ct);
                var snapshot = await BuildServerPresenceAsync(db, serverId, ct);

                if (becameOnline)
                {
                    await Clients.Group(ServerGroup(serverId)).PresenceUpdated(snapshot);
                }
                else
                {
                    await Clients.Caller.PresenceUpdated(snapshot);
                }
            }
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (Context.User?.TryGetUserId(out var userId) == true)
        {
            var wentOffline = presenceTracker.RemoveConnection(userId, Context.ConnectionId);
            if (wentOffline)
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();

                var serverIds = await db.ServerMembers
                    .AsNoTracking()
                    .Where(m => m.UserId == userId)
                    .Select(m => m.ServerId)
                    .ToListAsync();

                foreach (var serverId in serverIds)
                {
                    var snapshot = await BuildServerPresenceAsync(db, serverId, CancellationToken.None);
                    await Clients.Group(ServerGroup(serverId)).PresenceUpdated(snapshot);
                }
            }
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task JoinServerGroupAsync(Guid serverId)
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

        await Groups.AddToGroupAsync(Context.ConnectionId, ServerGroup(serverId), ct);
        var snapshot = await BuildServerPresenceAsync(db, serverId, ct);
        await Clients.Group(ServerGroup(serverId)).PresenceUpdated(snapshot);
    }

    public async Task<ChatMessageDto> SendMessageAsync(SendMessageRequest request)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var chatService = scope.ServiceProvider.GetRequiredService<ChatMessageService>();
        var dto = await chatService.CreateMessageAsync(userId, request, ct);

        await Clients.Group(ServerGroup(dto.ServerId)).MessageReceived(dto);
        return dto;
    }

    public async Task<ChatMessageDto> EditMessageAsync(EditMessageRequest request)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var chatService = scope.ServiceProvider.GetRequiredService<ChatMessageService>();
        var dto = await chatService.EditMessageAsync(userId, request, ct);

        await Clients.Group(ServerGroup(dto.ServerId)).MessageUpdated(dto);
        return dto;
    }

    public async Task DeleteMessageAsync(Guid messageId)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var chatService = scope.ServiceProvider.GetRequiredService<ChatMessageService>();
        var deleted = await chatService.DeleteMessageAsync(userId, messageId, ct);

        await Clients.Group(ServerGroup(deleted.ServerId)).MessageDeleted(deleted);
    }

    public async Task ToggleReactionAsync(Guid messageId, string reactionKey)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var chatService = scope.ServiceProvider.GetRequiredService<ChatMessageService>();
        var dto = await chatService.ToggleReactionAsync(userId, messageId, reactionKey, ct);

        if (dto is not null)
        {
            await Clients.Group(ServerGroup(dto.ServerId)).MessageUpdated(dto);
        }
    }

    public async Task TogglePinMessageAsync(Guid messageId)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var chatService = scope.ServiceProvider.GetRequiredService<ChatMessageService>();
        var dto = await chatService.TogglePinAsync(userId, messageId, ct);

        if (dto is not null)
        {
            await Clients.Group(ServerGroup(dto.ServerId)).MessageUpdated(dto);
        }
    }

    public async Task SendTypingAsync(Guid channelId)
    {
        var userId = GetRequiredUserId();
        var ct = Context.ConnectionAborted;

        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();

        var channel = await db.Channels
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == channelId, ct);

        if (channel is null)
        {
            return;
        }

        var memberInfo = await db.ServerMembers
            .AsNoTracking()
            .Where(m => m.ServerId == channel.ServerId && m.UserId == userId)
            .Select(m => new { m.User!.DisplayName })
            .FirstOrDefaultAsync(ct);

        if (memberInfo is null)
        {
            return;
        }

        await Clients.OthersInGroup(ServerGroup(channel.ServerId)).UserTyping(
            new TypingEventDto(channel.ServerId, channelId, userId, memberInfo.DisplayName));
    }

    private Guid GetRequiredUserId() =>
        Context.User?.TryGetUserId(out var id) == true
            ? id
            : throw new HubException("Требуется авторизация.");

    private async Task<PresenceSnapshotDto> BuildServerPresenceAsync(
        VoiceHubDbContext db,
        Guid serverId,
        CancellationToken ct)
    {
        var memberIds = await db.ServerMembers
            .AsNoTracking()
            .Where(m => m.ServerId == serverId)
            .Select(m => m.UserId)
            .ToListAsync(ct);

        return new PresenceSnapshotDto(serverId, presenceTracker.FilterOnlineUsers(memberIds));
    }
}
