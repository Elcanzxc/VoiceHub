namespace VoiceHub.Server.Data.Entities;

public static class ChatMediaKinds
{
    public const string Image = "image";
    public const string Video = "video";

    public static bool IsValid(string kind) =>
        kind is Image or Video;
}

public static class ChatReactionKeys
{
    public const string Heart = "heart";
    public const string Fire = "fire";
    public const string Like = "like";
    public const string Laugh = "laugh";
    public const string Wow = "wow";
    public const string Check = "check";

    public static bool IsValid(string key) =>
        key is Heart or Fire or Like or Laugh or Wow or Check;
}

/// <summary>
/// Комната внутри сервера (текстовая или голосовая).
/// </summary>
public sealed class ChannelEntity
{
    public Guid Id { get; set; }

    public Guid ServerId { get; set; }

    public ServerEntity? Server { get; set; }

    public required string Name { get; set; }

    public string Kind { get; set; } = ChannelKinds.Text;

    public int Position { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public ICollection<MessageEntity> Messages { get; set; } = [];
}

/// <summary>
/// Сообщение живого чата с поддержкой ответов, редактирования, закрепления, вложений и реакций.
/// </summary>
public sealed class MessageEntity
{
    public Guid Id { get; set; }

    public Guid ChannelId { get; set; }

    public ChannelEntity? Channel { get; set; }

    public Guid AuthorId { get; set; }

    public UserEntity? Author { get; set; }

    public required string Content { get; set; }

    public Guid? ReplyToMessageId { get; set; }

    public MessageEntity? ReplyToMessage { get; set; }

    public bool IsPinned { get; set; }

    public DateTimeOffset? EditedAtUtc { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public ICollection<MessageAttachmentEntity> Attachments { get; set; } = [];

    public ICollection<MessageReactionEntity> Reactions { get; set; } = [];
}

/// <summary>
/// Медиавложение сообщения (скриншот, фотография или видеоролик).
/// </summary>
public sealed class MessageAttachmentEntity
{
    public Guid Id { get; set; }

    public Guid MessageId { get; set; }

    public MessageEntity? Message { get; set; }

    public required string FileUrl { get; set; }

    public required string FileName { get; set; }

    public required string MediaKind { get; set; }

    public required string MimeType { get; set; }

    public long SizeBytes { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }
}

/// <summary>
/// Реакция пользователя на сообщение чата.
/// </summary>
public sealed class MessageReactionEntity
{
    public Guid MessageId { get; set; }

    public MessageEntity? Message { get; set; }

    public Guid UserId { get; set; }

    public UserEntity? User { get; set; }

    public required string ReactionKey { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }
}
