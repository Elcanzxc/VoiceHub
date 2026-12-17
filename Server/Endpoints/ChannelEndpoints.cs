using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;
using VoiceHub.Server.Hubs;
using VoiceHub.Server.Services;
using VoiceRoomHub = VoiceHub.Server.Hubs.VoiceHub;

namespace VoiceHub.Server.Endpoints;

/// <summary>
/// Эндпоинты создания и удаления комнат сервера (доступны Owner и делегированным Admin).
/// </summary>
public static class ChannelEndpoints
{
    public static void MapChannelEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/servers/{serverId:guid}/channels").RequireAuthorization();

        group.MapPost("/", CreateChannelAsync);
        group.MapDelete("/{channelId:guid}", DeleteChannelAsync);
    }

    private static async Task<IResult> CreateChannelAsync(
        Guid serverId,
        CreateChannelRequest request,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var callerId))
        {
            return Results.Unauthorized();
        }

        var membership = await db.ServerMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.ServerId == serverId && m.UserId == callerId, ct);

        if (membership is null || !ServerRoles.CanManageChannels(membership.Role))
        {
            return Results.Json(
                new ApiErrorResponse("Создавать комнаты может только создатель сервера или участник с правом управления."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        var name = (request.Name ?? string.Empty).Trim();
        if (name.Length is < 1 or > 36)
        {
            return Results.BadRequest(new ApiErrorResponse("Название комнаты должно быть от 1 до 36 символов."));
        }

        var kind = (request.Kind ?? string.Empty).Trim().ToLowerInvariant();
        if (!ChannelKinds.IsValid(kind))
        {
            return Results.BadRequest(new ApiErrorResponse("Тип комнаты должен быть text или voice."));
        }

        var maxPos = await db.Channels
            .Where(c => c.ServerId == serverId)
            .Select(c => (int?)c.Position)
            .MaxAsync(ct) ?? -1;

        var channel = new ChannelEntity
        {
            Id = Guid.NewGuid(),
            ServerId = serverId,
            Name = name,
            Kind = kind,
            Position = maxPos + 1,
            CreatedAtUtc = DateTimeOffset.UtcNow
        };

        db.Channels.Add(channel);
        await db.SaveChangesAsync(ct);

        await chatHub.Clients.Group(ChatHub.ServerGroup(serverId))
            .WorkspaceChanged(new WorkspaceChangedEventDto(serverId, "channel_created"));

        return Results.Ok(new ChannelDto(channel.Id, channel.ServerId, channel.Name, channel.Kind, channel.Position));
    }

    private static async Task<IResult> DeleteChannelAsync(
        Guid serverId,
        Guid channelId,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ChatMediaService chatMediaService,
        VoicePresenceTracker voicePresence,
        IHubContext<ChatHub, IChatClient> chatHub,
        IHubContext<VoiceRoomHub, IVoiceClient> voiceHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var callerId))
        {
            return Results.Unauthorized();
        }

        var membership = await db.ServerMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.ServerId == serverId && m.UserId == callerId, ct);

        if (membership is null || !ServerRoles.CanManageChannels(membership.Role))
        {
            return Results.Json(
                new ApiErrorResponse("Удалять комнаты может только создатель сервера или участник с правом управления."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        var totalChannels = await db.Channels.CountAsync(c => c.ServerId == serverId, ct);
        if (totalChannels <= 1)
        {
            return Results.BadRequest(new ApiErrorResponse("На сервере должна остаться хотя бы одна комната."));
        }

        var channel = await db.Channels
            .FirstOrDefaultAsync(c => c.Id == channelId && c.ServerId == serverId, ct);

        if (channel is null)
        {
            return Results.NotFound(new ApiErrorResponse("Комната не найдена."));
        }

        var attachmentUrls = await db.MessageAttachments
            .AsNoTracking()
            .Where(a => a.Message!.ChannelId == channelId)
            .Select(a => a.FileUrl)
            .ToListAsync(ct);

        db.Channels.Remove(channel);
        await db.SaveChangesAsync(ct);

        chatMediaService.DeleteMediaFiles(attachmentUrls);
        voicePresence.RemoveChannelParticipants(channelId);
        await voiceHub.Clients.Group(VoiceRoomHub.VoiceServerGroup(serverId))
            .VoicePresenceUpdated(voicePresence.GetServerPresence(serverId));
        await chatHub.Clients.Group(ChatHub.ServerGroup(serverId))
            .WorkspaceChanged(new WorkspaceChangedEventDto(serverId, "channel_deleted"));

        return Results.NoContent();
    }
}
