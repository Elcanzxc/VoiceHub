using System.Security.Claims;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Endpoints;

/// <summary>
/// REST-эндпоинты истории сообщений чата, закреплённых сообщений и загрузки фото/скриншотов/видео.
/// </summary>
public static class ChatEndpoints
{
    private const long MaxUploadRequestBytes = 55L * 1024 * 1024;

    public static void MapChatEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/channels/{channelId:guid}").RequireAuthorization();

        group.MapGet("/messages", GetChannelMessagesAsync);
        group.MapGet("/pins", GetPinnedMessagesAsync);
        group.MapPost("/attachments", UploadChatAttachmentAsync)
            .DisableAntiforgery()
            .WithMetadata(new RequestSizeLimitAttribute(MaxUploadRequestBytes));
    }

    private static async Task<IResult> GetChannelMessagesAsync(
        Guid channelId,
        int? limit,
        Guid? beforeId,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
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
            return Results.NotFound(new ApiErrorResponse("Комната не найдена."));
        }

        var isMember = await db.ServerMembers
            .AsNoTracking()
            .AnyAsync(m => m.ServerId == channel.ServerId && m.UserId == userId, ct);

        if (!isMember)
        {
            return Results.Json(
                new ApiErrorResponse("Нет доступа к истории этой комнаты."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        var take = Math.Clamp(limit ?? 50, 1, 100);
        var query = ChatMessageMapper.BuildHydratedMessagesQuery(db)
            .Where(m => m.ChannelId == channelId);

        if (beforeId is Guid cursorId)
        {
            var cursorUtc = await db.Messages
                .AsNoTracking()
                .Where(m => m.Id == cursorId && m.ChannelId == channelId)
                .Select(m => (DateTimeOffset?)m.CreatedAtUtc)
                .FirstOrDefaultAsync(ct);

            if (cursorUtc is DateTimeOffset cutoff)
            {
                query = query.Where(m => m.CreatedAtUtc < cutoff);
            }
        }

        var rawBatch = await query
            .OrderByDescending(m => m.CreatedAtUtc)
            .Take(take + 1)
            .ToListAsync(ct);

        var hasMore = rawBatch.Count > take;
        var page = rawBatch
            .Take(take)
            .OrderBy(m => m.CreatedAtUtc)
            .Select(m => ChatMessageMapper.ToDto(m, channel.ServerId))
            .ToList();

        return Results.Ok(new ChatHistoryResponse(page, hasMore));
    }

    private static async Task<IResult> GetPinnedMessagesAsync(
        Guid channelId,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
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
            return Results.NotFound(new ApiErrorResponse("Комната не найдена."));
        }

        var isMember = await db.ServerMembers
            .AsNoTracking()
            .AnyAsync(m => m.ServerId == channel.ServerId && m.UserId == userId, ct);

        if (!isMember)
        {
            return Results.Json(
                new ApiErrorResponse("Нет доступа к комнате."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        var pins = await ChatMessageMapper.BuildHydratedMessagesQuery(db)
            .Where(m => m.ChannelId == channelId && m.IsPinned)
            .OrderByDescending(m => m.CreatedAtUtc)
            .Take(50)
            .ToListAsync(ct);

        var dtos = pins
            .Select(m => ChatMessageMapper.ToDto(m, channel.ServerId))
            .ToList();

        return Results.Ok(dtos);
    }

    private static async Task<IResult> UploadChatAttachmentAsync(
        Guid channelId,
        HttpContext httpContext,
        IFormFile file,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ChatMediaService mediaService,
        CancellationToken ct)
    {
        var maxBodyFeature = httpContext.Features.Get<IHttpMaxRequestBodySizeFeature>();
        if (maxBodyFeature is { IsReadOnly: false })
        {
            maxBodyFeature.MaxRequestBodySize = MaxUploadRequestBytes;
        }

        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var channel = await db.Channels
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == channelId, ct);

        if (channel is null)
        {
            return Results.NotFound(new ApiErrorResponse("Комната не найдена."));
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

        var (attachment, error) = await mediaService.SaveChatMediaAsync(file, ct);
        return attachment is null
            ? Results.BadRequest(new ApiErrorResponse(error ?? "Ошибка загрузки вложения."))
            : Results.Ok(attachment);
    }
}
