namespace VoiceHub.Server.Contracts;

public sealed record UploadedAttachmentDto(
    string FileUrl,
    string FileName,
    string MediaKind,
    string MimeType,
    long SizeBytes);

public sealed record MessageAttachmentDto(
    Guid Id,
    string FileUrl,
    string FileName,
    string MediaKind,
    string MimeType,
    long SizeBytes);

public sealed record MessageReactionDto(
    string Key,
    int Count,
    IReadOnlyList<Guid> UserIds);

public sealed record MessageReplyPreviewDto(
    Guid MessageId,
    Guid AuthorId,
    string AuthorName,
    string AuthorColor,
    string ContentSnippet,
    bool HasAttachments);

public sealed record ChatMessageDto(
    Guid Id,
    Guid ServerId,
    Guid ChannelId,
    Guid AuthorId,
    string AuthorName,
    string? AuthorUsername,
    string AuthorColor,
    string? AuthorAvatarUrl,
    string Content,
    bool IsPinned,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? EditedAtUtc,
    MessageReplyPreviewDto? ReplyTo,
    IReadOnlyList<MessageAttachmentDto> Attachments,
    IReadOnlyList<MessageReactionDto> Reactions);

public sealed record ChatHistoryResponse(
    IReadOnlyList<ChatMessageDto> Messages,
    bool HasMore);

public sealed record SendMessageRequest(
    Guid ChannelId,
    string Content,
    Guid? ReplyToMessageId,
    IReadOnlyList<UploadedAttachmentDto>? Attachments);

public sealed record EditMessageRequest(
    Guid MessageId,
    string Content);

public sealed record MessageDeletedEventDto(
    Guid ServerId,
    Guid ChannelId,
    Guid MessageId);

public sealed record TypingEventDto(
    Guid ServerId,
    Guid ChannelId,
    Guid UserId,
    string DisplayName);

public sealed record PresenceSnapshotDto(
    Guid ServerId,
    IReadOnlyList<Guid> OnlineUserIds);

public sealed record WorkspaceChangedEventDto(
    Guid ServerId,
    string Reason);
