using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Загрузка и преобразование сообщений чата вместе с автором, цитатами, медиавложениями и реакциями.
/// </summary>
public static class ChatMessageMapper
{
    public static IQueryable<MessageEntity> BuildHydratedMessagesQuery(VoiceHubDbContext db) =>
        db.Messages
            .AsNoTracking()
            .AsSplitQuery()
            .Include(m => m.Author)
            .Include(m => m.Attachments)
            .Include(m => m.Reactions)
            .Include(m => m.ReplyToMessage)
            .ThenInclude(r => r!.Author)
            .Include(m => m.ReplyToMessage)
            .ThenInclude(r => r!.Attachments);

    public static async Task<ChatMessageDto?> LoadHydratedMessageDtoAsync(
        VoiceHubDbContext db,
        Guid messageId,
        Guid serverId,
        CancellationToken ct)
    {
        var entity = await BuildHydratedMessagesQuery(db)
            .FirstOrDefaultAsync(m => m.Id == messageId, ct);

        return entity is null ? null : ToDto(entity, serverId);
    }

    public static ChatMessageDto ToDto(MessageEntity message, Guid serverId)
    {
        var attachments = message.Attachments
            .OrderBy(a => a.CreatedAtUtc)
            .Select(a => new MessageAttachmentDto(
                Id: a.Id,
                FileUrl: a.FileUrl,
                FileName: a.FileName,
                MediaKind: a.MediaKind,
                MimeType: a.MimeType,
                SizeBytes: a.SizeBytes))
            .ToList();

        var reactions = message.Reactions
            .GroupBy(r => r.ReactionKey)
            .OrderBy(g => g.Min(x => x.CreatedAtUtc))
            .Select(g => new MessageReactionDto(
                Key: g.Key,
                Count: g.Count(),
                UserIds: g.OrderBy(x => x.CreatedAtUtc).Select(x => x.UserId).ToList()))
            .ToList();

        MessageReplyPreviewDto? replyDto = null;
        if (message.ReplyToMessage is not null)
        {
            var rawReply = message.ReplyToMessage.Content;
            var snippet = rawReply.Length > 100 ? $"{rawReply[..100]}…" : rawReply;
            replyDto = new MessageReplyPreviewDto(
                MessageId: message.ReplyToMessage.Id,
                AuthorId: message.ReplyToMessage.AuthorId,
                AuthorName: message.ReplyToMessage.Author?.DisplayName ?? "Участник",
                AuthorColor: message.ReplyToMessage.Author?.AccentColor ?? "#38BDF8",
                ContentSnippet: snippet,
                HasAttachments: message.ReplyToMessage.Attachments.Count > 0);
        }

        return new ChatMessageDto(
            Id: message.Id,
            ServerId: serverId,
            ChannelId: message.ChannelId,
            AuthorId: message.AuthorId,
            AuthorName: message.Author?.DisplayName ?? "Участник",
            AuthorUsername: message.Author?.Username,
            AuthorColor: message.Author?.AccentColor ?? "#38BDF8",
            AuthorAvatarUrl: message.Author?.AvatarUrl,
            Content: message.Content,
            IsPinned: message.IsPinned,
            CreatedAtUtc: message.CreatedAtUtc,
            EditedAtUtc: message.EditedAtUtc,
            ReplyTo: replyDto,
            Attachments: attachments,
            Reactions: reactions);
    }
}
