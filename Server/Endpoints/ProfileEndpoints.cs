using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Hubs;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Endpoints;

/// <summary>
/// Эндпоинты настройки профиля (логин @username, никнейм, карточка профиля, загрузка своей аватарки и баннера).
/// </summary>
public static partial class ProfileEndpoints
{
    [GeneratedRegex("^[a-z0-9_.-]{3,24}$")]
    private static partial Regex UsernameRegex();

    [GeneratedRegex("^#[0-9A-Fa-f]{6}$")]
    private static partial Regex HexColorRegex();

    public static void MapProfileEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/profile").RequireAuthorization();

        group.MapPut("/", UpdateProfileAsync);
        group.MapPost("/avatar", UploadAvatarAsync).DisableAntiforgery();
        group.MapDelete("/avatar", DeleteAvatarAsync);
        group.MapPost("/banner", UploadBannerAsync).DisableAntiforgery();
        group.MapDelete("/banner", DeleteBannerAsync);
    }

    private static async Task<IResult> UpdateProfileAsync(
        UpdateProfileRequest request,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var normalizedUsername = (request.Username ?? string.Empty)
            .Trim()
            .TrimStart('@')
            .ToLowerInvariant();

        if (!UsernameRegex().IsMatch(normalizedUsername))
        {
            return Results.BadRequest(new ApiErrorResponse(
                "Логин (@username) должен быть от 3 до 24 символов: латиница a-z, цифры, точка, дефис или подчёркивание."));
        }

        var displayName = (request.DisplayName ?? string.Empty).Trim();
        if (displayName.Length is < 1 or > 32)
        {
            return Results.BadRequest(new ApiErrorResponse("Никнейм должен быть от 1 до 32 символов."));
        }

        var bio = (request.Bio ?? string.Empty).Trim();
        if (bio.Length > 160)
        {
            return Results.BadRequest(new ApiErrorResponse("Описание карточки профиля — не более 160 символов."));
        }

        var accentColor = string.IsNullOrWhiteSpace(request.AccentColor)
            ? "#38BDF8"
            : request.AccentColor.Trim();

        if (!HexColorRegex().IsMatch(accentColor))
        {
            return Results.BadRequest(new ApiErrorResponse("Некорректный формат цвета акцента."));
        }

        var usernameTaken = await db.Users.AnyAsync(
            u => u.Username == normalizedUsername && u.Id != userId,
            ct);

        if (usernameTaken)
        {
            return Results.Conflict(new ApiErrorResponse("Этот @логин уже занят другим пользователем."));
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null)
        {
            return Results.Unauthorized();
        }

        user.Username = normalizedUsername;
        user.DisplayName = displayName;
        user.Bio = bio;
        user.AccentColor = accentColor;
        user.IsProfileCompleted = true;

        await db.SaveChangesAsync(ct);
        await NotifyUserServersAsync(db, chatHub, userId, ct);
        return Results.Ok(WorkspaceMapper.ToProfileDto(user));
    }

    private static Task<IResult> UploadAvatarAsync(
        IFormFile file,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ProfileMediaService mediaService,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct) =>
        UploadProfileImageCoreAsync(file, "avatars", isAvatar: true, principal, db, mediaService, chatHub, ct);

    private static Task<IResult> UploadBannerAsync(
        IFormFile file,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ProfileMediaService mediaService,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct) =>
        UploadProfileImageCoreAsync(file, "banners", isAvatar: false, principal, db, mediaService, chatHub, ct);

    private static async Task<IResult> UploadProfileImageCoreAsync(
        IFormFile file,
        string folder,
        bool isAvatar,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ProfileMediaService mediaService,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null)
        {
            return Results.Unauthorized();
        }

        var previous = isAvatar ? user.AvatarUrl : user.BannerUrl;
        var (relativeUrl, error) = await mediaService.SaveImageAsync(file, folder, previous, ct);
        if (relativeUrl is null)
        {
            return Results.BadRequest(new ApiErrorResponse(error ?? "Не удалось загрузить изображение."));
        }

        if (isAvatar)
        {
            user.AvatarUrl = relativeUrl;
        }
        else
        {
            user.BannerUrl = relativeUrl;
        }

        await db.SaveChangesAsync(ct);
        await NotifyUserServersAsync(db, chatHub, userId, ct);
        return Results.Ok(WorkspaceMapper.ToProfileDto(user));
    }

    private static async Task<IResult> DeleteAvatarAsync(
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ProfileMediaService mediaService,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null)
        {
            return Results.Unauthorized();
        }

        mediaService.DeleteLocalUpload(user.AvatarUrl);
        user.AvatarUrl = null;
        await db.SaveChangesAsync(ct);
        await NotifyUserServersAsync(db, chatHub, userId, ct);
        return Results.Ok(WorkspaceMapper.ToProfileDto(user));
    }

    private static async Task<IResult> DeleteBannerAsync(
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        ProfileMediaService mediaService,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null)
        {
            return Results.Unauthorized();
        }

        mediaService.DeleteLocalUpload(user.BannerUrl);
        user.BannerUrl = null;
        await db.SaveChangesAsync(ct);
        await NotifyUserServersAsync(db, chatHub, userId, ct);
        return Results.Ok(WorkspaceMapper.ToProfileDto(user));
    }

    private static async Task NotifyUserServersAsync(
        VoiceHubDbContext db,
        IHubContext<ChatHub, IChatClient> chatHub,
        Guid userId,
        CancellationToken ct)
    {
        var serverIds = await db.ServerMembers
            .AsNoTracking()
            .Where(m => m.UserId == userId)
            .Select(m => m.ServerId)
            .ToListAsync(ct);

        foreach (var serverId in serverIds)
        {
            await chatHub.Clients.Group(ChatHub.ServerGroup(serverId))
                .WorkspaceChanged(new WorkspaceChangedEventDto(serverId, "profile_updated"));
        }
    }
}
