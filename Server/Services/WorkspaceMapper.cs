using System.Security.Cryptography;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Преобразование доменных сущностей в DTO и генерация инициалов и инвайт-кодов.
/// </summary>
public static class WorkspaceMapper
{
    private const string InviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public static UserProfileDto ToProfileDto(UserEntity user) =>
        new(
            Id: user.Id,
            Email: user.Email,
            Username: user.Username,
            DisplayName: user.DisplayName,
            Bio: user.Bio,
            AccentColor: user.AccentColor,
            AvatarUrl: user.AvatarUrl,
            BannerUrl: user.BannerUrl,
            IsProfileCompleted: user.IsProfileCompleted);

    public static ServerDetailsDto ToServerDetailsDto(ServerEntity server, Guid currentUserId)
    {
        var orderedChannels = server.Channels
            .OrderBy(c => c.Position)
            .ThenBy(c => c.CreatedAtUtc)
            .Select(c => new ChannelDto(c.Id, c.ServerId, c.Name, c.Kind, c.Position))
            .ToList();

        var orderedMembers = server.Members
            .OrderByDescending(m => m.Role == ServerRoles.Owner)
            .ThenByDescending(m => m.Role == ServerRoles.Admin)
            .ThenBy(m => m.JoinedAtUtc)
            .Select(m => new ServerMemberDto(
                UserId: m.UserId,
                Username: m.User?.Username,
                DisplayName: m.User?.DisplayName ?? "Участник",
                Bio: m.User?.Bio ?? string.Empty,
                AccentColor: m.User?.AccentColor ?? "#38BDF8",
                AvatarUrl: m.User?.AvatarUrl,
                BannerUrl: m.User?.BannerUrl,
                Role: m.Role,
                JoinedAtUtc: m.JoinedAtUtc))
            .ToList();

        var myRole = server.Members
            .FirstOrDefault(m => m.UserId == currentUserId)?.Role ?? ServerRoles.Member;

        var activeInvite = server.Invites
            .OrderByDescending(i => i.CreatedAtUtc)
            .FirstOrDefault()?.Code ?? string.Empty;

        return new ServerDetailsDto(
            Id: server.Id,
            Name: server.Name,
            Initials: ComputeInitials(server.Name),
            AccentFrom: server.AccentFrom,
            AccentTo: server.AccentTo,
            OwnerId: server.OwnerId,
            MyRole: myRole,
            InviteCode: activeInvite,
            MemberCount: orderedMembers.Count,
            Channels: orderedChannels,
            Members: orderedMembers);
    }

    public static string ComputeInitials(string name)
    {
        var words = name
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        if (words.Length >= 2)
        {
            return $"{char.ToUpperInvariant(words[0][0])}{char.ToUpperInvariant(words[1][0])}";
        }

        if (words.Length == 1 && words[0].Length >= 2)
        {
            return words[0][..2].ToUpperInvariant();
        }

        return words.Length == 1 ? words[0].ToUpperInvariant() : "VH";
    }

    public static string GenerateInviteCode()
    {
        Span<char> chars = stackalloc char[6];
        for (var i = 0; i < chars.Length; i++)
        {
            chars[i] = InviteAlphabet[RandomNumberGenerator.GetInt32(InviteAlphabet.Length)];
        }

        return $"VH-{new string(chars)}";
    }
}
