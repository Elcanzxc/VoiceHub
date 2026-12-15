namespace VoiceHub.Server.Contracts;

public sealed record ChannelDto(
    Guid Id,
    Guid ServerId,
    string Name,
    string Kind,
    int Position);

public sealed record ServerMemberDto(
    Guid UserId,
    string? Username,
    string DisplayName,
    string Bio,
    string AccentColor,
    string? AvatarUrl,
    string? BannerUrl,
    string Role,
    DateTimeOffset JoinedAtUtc);

public sealed record ServerDetailsDto(
    Guid Id,
    string Name,
    string Initials,
    string AccentFrom,
    string AccentTo,
    Guid OwnerId,
    string MyRole,
    string InviteCode,
    int MemberCount,
    IReadOnlyList<ChannelDto> Channels,
    IReadOnlyList<ServerMemberDto> Members);

public sealed record CreateServerRequest(
    string Name,
    string AccentFrom,
    string AccentTo);

public sealed record JoinServerRequest(string InviteCode);

public sealed record CreateChannelRequest(
    string Name,
    string Kind);

public sealed record UpdateMemberRoleRequest(string Role);
