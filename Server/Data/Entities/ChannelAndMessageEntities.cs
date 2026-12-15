namespace VoiceHub.Server.Data.Entities;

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
/// Сообщение текстового или эфирного чата (схема заложена сразу под Итерацию 4 — ChatHub).
/// </summary>
public sealed class MessageEntity
{
    public Guid Id { get; set; }

    public Guid ChannelId { get; set; }

    public ChannelEntity? Channel { get; set; }

    public Guid AuthorId { get; set; }

    public UserEntity? Author { get; set; }

    public required string Content { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }
}
