using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;
using VoiceHub.Server.Hubs;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Endpoints;

/// <summary>
/// Эндпоинты серверов, инвайт-кодов и делегирования прав управления (Owner → Admin).
/// </summary>
public static partial class WorkspaceEndpoints
{
    [GeneratedRegex("^#[0-9A-Fa-f]{6}$")]
    private static partial Regex HexColorRegex();

    public static void MapWorkspaceEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/servers").RequireAuthorization();

        group.MapGet("/", GetMyServersAsync);
        group.MapPost("/", CreateServerAsync);
        group.MapPost("/join", JoinServerByInviteAsync);
        group.MapPut("/{serverId:guid}/members/{memberUserId:guid}/role", UpdateMemberRoleAsync);
    }

    internal static IQueryable<ServerEntity> LoadUserServersQuery(VoiceHubDbContext db) =>
        db.Servers
            .AsNoTracking()
            .AsSplitQuery()
            .Include(s => s.Channels)
            .Include(s => s.Invites)
            .Include(s => s.Members)
            .ThenInclude(m => m.User);

    private static async Task<IResult> GetMyServersAsync(
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var servers = await LoadUserServersQuery(db)
            .Where(s => s.Members.Any(m => m.UserId == userId))
            .OrderBy(s => s.CreatedAtUtc)
            .ToListAsync(ct);

        var result = servers
            .Select(s => WorkspaceMapper.ToServerDetailsDto(s, userId))
            .ToList();

        return Results.Ok(result);
    }

    private static async Task<IResult> CreateServerAsync(
        CreateServerRequest request,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var name = (request.Name ?? string.Empty).Trim();
        if (name.Length is < 2 or > 48)
        {
            return Results.BadRequest(new ApiErrorResponse("Название сервера должно быть от 2 до 48 символов."));
        }

        var rawFrom = request.AccentFrom ?? string.Empty;
        var rawTo = request.AccentTo ?? string.Empty;
        var accentFrom = HexColorRegex().IsMatch(rawFrom) ? rawFrom.Trim() : "#38BDF8";
        var accentTo = HexColorRegex().IsMatch(rawTo) ? rawTo.Trim() : "#818CF8";

        var now = DateTimeOffset.UtcNow;
        var serverId = Guid.NewGuid();
        var inviteCode = await GenerateUniqueInviteCodeAsync(db, ct);

        var server = new ServerEntity
        {
            Id = serverId,
            Name = name,
            AccentFrom = accentFrom,
            AccentTo = accentTo,
            OwnerId = userId,
            CreatedAtUtc = now,
            Members =
            [
                new ServerMemberEntity
                {
                    ServerId = serverId,
                    UserId = userId,
                    Role = ServerRoles.Owner,
                    JoinedAtUtc = now
                }
            ],
            Invites =
            [
                new ServerInviteEntity
                {
                    Id = Guid.NewGuid(),
                    ServerId = serverId,
                    Code = inviteCode,
                    CreatedByUserId = userId,
                    CreatedAtUtc = now
                }
            ],
            Channels =
            [
                new ChannelEntity
                {
                    Id = Guid.NewGuid(),
                    ServerId = serverId,
                    Name = "общий",
                    Kind = ChannelKinds.Text,
                    Position = 0,
                    CreatedAtUtc = now
                },
                new ChannelEntity
                {
                    Id = Guid.NewGuid(),
                    ServerId = serverId,
                    Name = "Гостиная",
                    Kind = ChannelKinds.Voice,
                    Position = 1,
                    CreatedAtUtc = now
                }
            ]
        };

        db.Servers.Add(server);
        await db.SaveChangesAsync(ct);

        var hydrated = await LoadUserServersQuery(db).FirstAsync(s => s.Id == serverId, ct);
        return Results.Ok(WorkspaceMapper.ToServerDetailsDto(hydrated, userId));
    }

    private static async Task<IResult> JoinServerByInviteAsync(
        JoinServerRequest request,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var code = (request.InviteCode ?? string.Empty).Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(code))
        {
            return Results.BadRequest(new ApiErrorResponse("Введите инвайт-код сервера."));
        }

        var invite = await db.ServerInvites
            .AsNoTracking()
            .FirstOrDefaultAsync(i => i.Code == code, ct);

        if (invite is null || (invite.ExpiresAtUtc is not null && invite.ExpiresAtUtc < DateTimeOffset.UtcNow))
        {
            return Results.NotFound(new ApiErrorResponse("Инвайт-код не найден или срок его действия истёк."));
        }

        var alreadyMember = await db.ServerMembers
            .AnyAsync(m => m.ServerId == invite.ServerId && m.UserId == userId, ct);

        if (!alreadyMember)
        {
            db.ServerMembers.Add(new ServerMemberEntity
            {
                ServerId = invite.ServerId,
                UserId = userId,
                Role = ServerRoles.Member,
                JoinedAtUtc = DateTimeOffset.UtcNow
            });
            await db.SaveChangesAsync(ct);

            await chatHub.Clients.Group(ChatHub.ServerGroup(invite.ServerId))
                .WorkspaceChanged(new WorkspaceChangedEventDto(invite.ServerId, "member_joined"));
        }

        var hydrated = await LoadUserServersQuery(db).FirstAsync(s => s.Id == invite.ServerId, ct);
        return Results.Ok(WorkspaceMapper.ToServerDetailsDto(hydrated, userId));
    }

    private static async Task<IResult> UpdateMemberRoleAsync(
        Guid serverId,
        Guid memberUserId,
        UpdateMemberRoleRequest request,
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        IHubContext<ChatHub, IChatClient> chatHub,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var callerId))
        {
            return Results.Unauthorized();
        }

        var callerMembership = await db.ServerMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.ServerId == serverId && m.UserId == callerId, ct);

        if (callerMembership is null || callerMembership.Role != ServerRoles.Owner)
        {
            return Results.Json(
                new ApiErrorResponse("Выдавать и забирать права управления сервером может только создатель сервера."),
                statusCode: StatusCodes.Status403Forbidden);
        }

        if (memberUserId == callerId)
        {
            return Results.BadRequest(new ApiErrorResponse("Создатель сервера всегда сохраняет роль владельца."));
        }

        var nextRole = (request.Role ?? string.Empty).Trim().ToLowerInvariant();
        if (nextRole is not (ServerRoles.Admin or ServerRoles.Member))
        {
            return Results.BadRequest(new ApiErrorResponse("Допустимые роли участника: admin или member."));
        }

        var targetMembership = await db.ServerMembers
            .FirstOrDefaultAsync(m => m.ServerId == serverId && m.UserId == memberUserId, ct);

        if (targetMembership is null)
        {
            return Results.NotFound(new ApiErrorResponse("Участник не найден на этом сервере."));
        }

        targetMembership.Role = nextRole;
        await db.SaveChangesAsync(ct);

        await chatHub.Clients.Group(ChatHub.ServerGroup(serverId))
            .WorkspaceChanged(new WorkspaceChangedEventDto(serverId, "role_updated"));

        var hydrated = await LoadUserServersQuery(db).FirstAsync(s => s.Id == serverId, ct);
        return Results.Ok(WorkspaceMapper.ToServerDetailsDto(hydrated, callerId));
    }

    private static async Task<string> GenerateUniqueInviteCodeAsync(VoiceHubDbContext db, CancellationToken ct)
    {
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var candidate = WorkspaceMapper.GenerateInviteCode();
            var exists = await db.ServerInvites.AnyAsync(i => i.Code == candidate, ct);
            if (!exists)
            {
                return candidate;
            }
        }

        return $"VH-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
    }
}
