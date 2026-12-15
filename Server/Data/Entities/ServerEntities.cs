namespace VoiceHub.Server.Data.Entities;

public static class ServerRoles
{
    public const string Owner = "owner";
    public const string Admin = "admin";
    public const string Member = "member";

    public static bool CanManageChannels(string role) =>
        role is Owner or Admin;
}

public static class ChannelKinds
{
    public const string Text = "text";
    public const string Voice = "voice";

    public static bool IsValid(string kind) =>
        kind is Text or Voice;
}

/// <summary>
/// Пользовательский сервер друзей.
/// </summary>
public sealed class ServerEntity
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public string AccentFrom { get; set; } = "#38BDF8";

    public string AccentTo { get; set; } = "#818CF8";

    public Guid OwnerId { get; set; }

    public UserEntity? Owner { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public ICollection<ServerMemberEntity> Members { get; set; } = [];

    public ICollection<ChannelEntity> Channels { get; set; } = [];

    public ICollection<ServerInviteEntity> Invites { get; set; } = [];
}

/// <summary>
/// Участник сервера и его роль (owner, admin с правом управления комнатами, либо member).
/// </summary>
public sealed class ServerMemberEntity
{
    public Guid ServerId { get; set; }

    public ServerEntity? Server { get; set; }

    public Guid UserId { get; set; }

    public UserEntity? User { get; set; }

    public string Role { get; set; } = ServerRoles.Member;

    public DateTimeOffset JoinedAtUtc { get; set; }
}

/// <summary>
/// Инвайт-код для приглашения друзей на сервер.
/// </summary>
public sealed class ServerInviteEntity
{
    public Guid Id { get; set; }

    public Guid ServerId { get; set; }

    public ServerEntity? Server { get; set; }

    public required string Code { get; set; }

    public Guid CreatedByUserId { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public DateTimeOffset? ExpiresAtUtc { get; set; }
}
