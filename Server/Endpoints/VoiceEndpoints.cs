using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Endpoints;

/// <summary>
/// Выдача защищённых LiveKit JWT-токенов для голосовых комнат и чтение голосового присутствия сервера.
/// </summary>
public static class VoiceEndpoints
{
    public static void MapVoiceEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/channels/{channelId:guid}/voice-token", IssueVoiceTokenAsync)
            .RequireAuthorization();

        app.MapGet("/api/servers/{serverId:guid}/voice-presence", GetServerVoicePresenceAsync)
            .RequireAuthorization();
    }

    private static async Task<IResult> IssueVoiceTokenAsync(
        Guid channelId,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        LiveKitTokenService liveKitTokens,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var channel = await db.Channels
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == channelId, ct);

        if (channel is null)
        {
            return Results.NotFound(new ApiErrorResponse("Голосовая комната не найдена."));
        }

        if (channel.Kind != ChannelKinds.Voice)
        {
            return Results.BadRequest(new ApiErrorResponse("Токен голоса выдаётся только для голосовых комнат."));
        }

        var isMember = await db.ServerMembers
            .AsNoTracking()
            .AnyAsync(m => m.ServerId == channel.ServerId && m.UserId == userId, ct);

        if (!isMember)
        {
            return Results.Json(
                new ApiErrorResponse("Вы не состоите на этом сервере."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        var user = await db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
        {
            return Results.Unauthorized();
        }

        var response = liveKitTokens.IssueRoomToken(user, channel.ServerId, channel.Id);
        return Results.Ok(response);
    }

    private static async Task<IResult> GetServerVoicePresenceAsync(
        Guid serverId,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        VoicePresenceTracker voicePresence,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var isMember = await db.ServerMembers
            .AsNoTracking()
            .AnyAsync(m => m.ServerId == serverId && m.UserId == userId, ct);

        if (!isMember)
        {
            return Results.Json(
                new ApiErrorResponse("Нет доступа к серверу."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        return Results.Ok(voicePresence.GetServerPresence(serverId));
    }
}
