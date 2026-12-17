namespace VoiceHub.Server.Contracts;

public sealed record VoiceTokenResponse(
    string Token,
    string WsUrl,
    string RoomName,
    Guid ServerId,
    Guid ChannelId);

public sealed record VoiceParticipantStateDto(
    Guid UserId,
    Guid ServerId,
    Guid ChannelId,
    string DisplayName,
    string? Username,
    string? AvatarUrl,
    string AccentColor,
    bool IsMuted,
    bool IsDeafened,
    bool IsCameraOn,
    bool IsScreenSharing,
    DateTimeOffset JoinedAtUtc);

public sealed record UpdateVoiceStateRequest(
    Guid ChannelId,
    bool IsMuted,
    bool IsDeafened,
    bool IsCameraOn,
    bool IsScreenSharing);

public sealed record ServerVoicePresenceDto(
    Guid ServerId,
    IReadOnlyList<VoiceParticipantStateDto> Participants);
