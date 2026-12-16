using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Доменная логика отправки, редактирования, удаления, реакций и закрепления сообщений живого чата.
/// Вызывается внутри короткоживущего scope из ChatHub.
/// </summary>
public sealed class ChatMessageService(
    VoiceHubDbContext db,
    ChatMediaService chatMediaService)
{
    private const int MaxAttachmentsPerMessage = 4;

    public async Task<ChatMessageDto> CreateMessageAsync(
        Guid userId,
        SendMessageRequest request,
        CancellationToken ct)
    {
        var content = (request.Content ?? string.Empty).Trim();
        var incomingAttachments = request.Attachments ?? [];

        if (content.Length > 4000)
        {
            throw new HubException("Сообщение не может быть длиннее 4000 символов.");
        }

        if (incomingAttachments.Count > MaxAttachmentsPerMessage)
        {
            throw new HubException("К одному сообщению можно прикрепить не более 4 файлов.");
        }

        if (content.Length == 0 && incomingAttachments.Count == 0)
        {
            throw new HubException("Введите текст сообщения или прикрепите медиафайл.");
        }

        foreach (var item in incomingAttachments)
        {
            if (!chatMediaService.IsValidStagedUpload(item))
            {
                throw new HubException("Одно из вложений не прошло проверку сервера.");
            }
        }

        var channel = await db.Channels
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.ChannelId, ct)
            ?? throw new HubException("Комната не найдена.");

        await EnsureMemberRoleAsync(channel.ServerId, userId, ct);

        Guid? verifiedReplyId = null;
        if (request.ReplyToMessageId is Guid replyId)
        {
            var replyExists = await db.Messages
                .AsNoTracking()
                .AnyAsync(m => m.Id == replyId && m.ChannelId == channel.Id, ct);

            if (replyExists)
            {
                verifiedReplyId = replyId;
            }
        }

        var now = DateTimeOffset.UtcNow;
        var messageId = Guid.NewGuid();
        var entity = new MessageEntity
        {
            Id = messageId,
            ChannelId = channel.Id,
            AuthorId = userId,
            Content = content,
            ReplyToMessageId = verifiedReplyId,
            CreatedAtUtc = now,
            Attachments = incomingAttachments
                .Select((att, idx) => new MessageAttachmentEntity
                {
                    Id = Guid.NewGuid(),
                    MessageId = messageId,
                    FileUrl = att.FileUrl,
                    FileName = att.FileName,
                    MediaKind = att.MediaKind,
                    MimeType = att.MimeType,
                    SizeBytes = att.SizeBytes,
                    CreatedAtUtc = now.AddMilliseconds(idx)
                })
                .ToList()
        };

        db.Messages.Add(entity);
        await db.SaveChangesAsync(ct);

        return await ChatMessageMapper.LoadHydratedMessageDtoAsync(db, messageId, channel.ServerId, ct)
            ?? throw new HubException("Не удалось загрузить отправленное сообщение.");
    }

    public async Task<ChatMessageDto> EditMessageAsync(
        Guid userId,
        EditMessageRequest request,
        CancellationToken ct)
    {
        var nextContent = (request.Content ?? string.Empty).Trim();
        if (nextContent.Length > 4000)
        {
            throw new HubException("Сообщение слишком длинное.");
        }

        var message = await db.Messages
            .Include(m => m.Channel)
            .Include(m => m.Attachments)
            .FirstOrDefaultAsync(m => m.Id == request.MessageId, ct)
            ?? throw new HubException("Сообщение не найдено.");

        if (message.AuthorId != userId)
        {
            throw new HubException("Редактировать можно только свои сообщения.");
        }

        if (nextContent.Length == 0 && message.Attachments.Count == 0)
        {
            throw new HubException("Текст сообщения без вложений не может быть пустым.");
        }

        message.Content = nextContent;
        message.EditedAtUtc = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);

        var serverId = message.Channel!.ServerId;
        return await ChatMessageMapper.LoadHydratedMessageDtoAsync(db, message.Id, serverId, ct)
            ?? throw new HubException("Ошибка обновления сообщения.");
    }

    public async Task<MessageDeletedEventDto> DeleteMessageAsync(
        Guid userId,
        Guid messageId,
        CancellationToken ct)
    {
        var message = await db.Messages
            .Include(m => m.Channel)
            .Include(m => m.Attachments)
            .FirstOrDefaultAsync(m => m.Id == messageId, ct)
            ?? throw new HubException("Сообщение уже удалено.");

        var serverId = message.Channel!.ServerId;
        var role = await EnsureMemberRoleAsync(serverId, userId, ct);

        if (message.AuthorId != userId && !ServerRoles.CanManageChannels(role))
        {
            throw new HubException("Удалять чужие сообщения могут только создатель сервера и управляющие.");
        }

        var mediaUrls = message.Attachments.Select(a => a.FileUrl).ToList();
        var channelId = message.ChannelId;

        db.Messages.Remove(message);
        await db.SaveChangesAsync(ct);

        chatMediaService.DeleteMediaFiles(mediaUrls);
        return new MessageDeletedEventDto(serverId, channelId, messageId);
    }

    public async Task<ChatMessageDto?> ToggleReactionAsync(
        Guid userId,
        Guid messageId,
        string reactionKey,
        CancellationToken ct)
    {
        var key = (reactionKey ?? string.Empty).Trim().ToLowerInvariant();
        if (!ChatReactionKeys.IsValid(key))
        {
            throw new HubException("Неподдерживаемая реакция.");
        }

        var message = await db.Messages
            .AsNoTracking()
            .Include(m => m.Channel)
            .FirstOrDefaultAsync(m => m.Id == messageId, ct)
            ?? throw new HubException("Сообщение не найдено.");

        var serverId = message.Channel!.ServerId;
        await EnsureMemberRoleAsync(serverId, userId, ct);

        var existing = await db.MessageReactions.FirstOrDefaultAsync(
            r => r.MessageId == messageId && r.UserId == userId && r.ReactionKey == key,
            ct);

        if (existing is null)
        {
            db.MessageReactions.Add(new MessageReactionEntity
            {
                MessageId = messageId,
                UserId = userId,
                ReactionKey = key,
                CreatedAtUtc = DateTimeOffset.UtcNow
            });
        }
        else
        {
            db.MessageReactions.Remove(existing);
        }

        await db.SaveChangesAsync(ct);
        return await ChatMessageMapper.LoadHydratedMessageDtoAsync(db, messageId, serverId, ct);
    }

    public async Task<ChatMessageDto?> TogglePinAsync(
        Guid userId,
        Guid messageId,
        CancellationToken ct)
    {
        var message = await db.Messages
            .Include(m => m.Channel)
            .FirstOrDefaultAsync(m => m.Id == messageId, ct)
            ?? throw new HubException("Сообщение не найдено.");

        var serverId = message.Channel!.ServerId;
        var role = await EnsureMemberRoleAsync(serverId, userId, ct);

        if (!ServerRoles.CanManageChannels(role))
        {
            throw new HubException("Закреплять сообщения могут создатель сервера и управляющие.");
        }

        message.IsPinned = !message.IsPinned;
        await db.SaveChangesAsync(ct);
        return await ChatMessageMapper.LoadHydratedMessageDtoAsync(db, messageId, serverId, ct);
    }

    private async Task<string> EnsureMemberRoleAsync(Guid serverId, Guid userId, CancellationToken ct)
    {
        var role = await db.ServerMembers
            .AsNoTracking()
            .Where(m => m.ServerId == serverId && m.UserId == userId)
            .Select(m => m.Role)
            .FirstOrDefaultAsync(ct);

        return role ?? throw new HubException("Вы не являетесь участником этого сервера.");
    }
}
