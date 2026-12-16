using System.Text.RegularExpressions;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Безопасная загрузка фото, скриншотов и видео для живого чата с проверкой бинарных сигнатур (magic bytes).
/// </summary>
public sealed partial class ChatMediaService(IWebHostEnvironment env)
{
    private const long MaxImageBytes = 15L * 1024 * 1024;
    private const long MaxVideoBytes = 50L * 1024 * 1024;

    [GeneratedRegex("^/uploads/chat/[a-f0-9]{32}\\.(png|jpg|webp|gif|mp4|mov|webm)$")]
    private static partial Regex StagedChatFileRegex();

    public async Task<(UploadedAttachmentDto? Attachment, string? Error)> SaveChatMediaAsync(
        IFormFile file,
        CancellationToken ct)
    {
        if (file.Length <= 0)
        {
            return (null, "Файл пустой.");
        }

        await using var stream = file.OpenReadStream();
        byte[] header = new byte[16];
        var read = await stream.ReadAsync(header.AsMemory(0, header.Length), ct);

        var detected = DetectMediaSignature(header.AsSpan(0, read));
        if (detected is null)
        {
            return (null, "Поддерживаются фото (PNG, JPG, WebP, GIF) и видео (MP4, WebM, MOV).");
        }

        var (ext, mediaKind, mimeType) = detected.Value;
        var maxBytes = mediaKind == ChatMediaKinds.Video ? MaxVideoBytes : MaxImageBytes;
        if (file.Length > maxBytes)
        {
            var limitMb = maxBytes / (1024 * 1024);
            return (null, $"Размер файла превышает лимит {limitMb} МБ.");
        }

        var webRoot = ResolveWebRoot();
        var chatDir = Path.Combine(webRoot, "uploads", "chat");
        Directory.CreateDirectory(chatDir);

        var storedFileName = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(chatDir, storedFileName);

        stream.Position = 0;
        await using (var output = File.Create(fullPath))
        {
            await stream.CopyToAsync(output, ct);
        }

        var originalName = SanitizeDisplayName(file.FileName, ext);
        return (new UploadedAttachmentDto(
            FileUrl: $"/uploads/chat/{storedFileName}",
            FileName: originalName,
            MediaKind: mediaKind,
            MimeType: mimeType,
            SizeBytes: file.Length), null);
    }

    public bool IsValidStagedUpload(UploadedAttachmentDto candidate)
    {
        if (string.IsNullOrWhiteSpace(candidate.FileUrl)
            || !StagedChatFileRegex().IsMatch(candidate.FileUrl)
            || !ChatMediaKinds.IsValid(candidate.MediaKind))
        {
            return false;
        }

        var webRoot = ResolveWebRoot();
        var relative = candidate.FileUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var fullPath = Path.GetFullPath(Path.Combine(webRoot, relative));
        var allowedDir = Path.GetFullPath(Path.Combine(webRoot, "uploads", "chat"));

        return fullPath.StartsWith(allowedDir, StringComparison.OrdinalIgnoreCase)
            && File.Exists(fullPath);
    }

    public void DeleteMediaFiles(IEnumerable<string> relativeUrls)
    {
        var webRoot = ResolveWebRoot();
        var allowedDir = Path.GetFullPath(Path.Combine(webRoot, "uploads", "chat"));

        foreach (var url in relativeUrls)
        {
            if (string.IsNullOrWhiteSpace(url) || !StagedChatFileRegex().IsMatch(url))
            {
                continue;
            }

            var relative = url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
            var fullPath = Path.GetFullPath(Path.Combine(webRoot, relative));
            if (fullPath.StartsWith(allowedDir, StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
            {
                try
                {
                    File.Delete(fullPath);
                }
                catch (IOException)
                {
                    // Файл может дочитываться клиентом; не прерываем удаление сообщения.
                }
            }
        }
    }

    private string ResolveWebRoot() =>
        string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

    private static string SanitizeDisplayName(string? rawName, string fallbackExt)
    {
        var clean = Path.GetFileName(rawName ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(clean))
        {
            return $"clipboard-{DateTimeOffset.UtcNow:HHmmss}{fallbackExt}";
        }

        return clean.Length > 120 ? clean[..120] : clean;
    }

    private static (string Extension, string MediaKind, string MimeType)? DetectMediaSignature(
        ReadOnlySpan<byte> header)
    {
        if (header.Length >= 8
            && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47)
        {
            return (".png", ChatMediaKinds.Image, "image/png");
        }

        if (header.Length >= 3
            && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
        {
            return (".jpg", ChatMediaKinds.Image, "image/jpeg");
        }

        if (header.Length >= 12
            && header[0] == (byte)'R' && header[1] == (byte)'I'
            && header[2] == (byte)'F' && header[3] == (byte)'F'
            && header[8] == (byte)'W' && header[9] == (byte)'E'
            && header[10] == (byte)'B' && header[11] == (byte)'P')
        {
            return (".webp", ChatMediaKinds.Image, "image/webp");
        }

        if (header.Length >= 6
            && header[0] == (byte)'G' && header[1] == (byte)'I' && header[2] == (byte)'F'
            && header[3] == (byte)'8' && (header[4] == (byte)'7' || header[4] == (byte)'9')
            && header[5] == (byte)'a')
        {
            return (".gif", ChatMediaKinds.Image, "image/gif");
        }

        // WebM / Matroska EBML header (1A 45 DF A3)
        if (header.Length >= 4
            && header[0] == 0x1A && header[1] == 0x45 && header[2] == 0xDF && header[3] == 0xA3)
        {
            return (".webm", ChatMediaKinds.Video, "video/webm");
        }

        // MP4 / QuickTime ISO-BMFF 'ftyp' box at offset 4..7
        if (header.Length >= 12
            && header[4] == (byte)'f' && header[5] == (byte)'t'
            && header[6] == (byte)'y' && header[7] == (byte)'p')
        {
            var isQuickTime = header[8] == (byte)'q' && header[9] == (byte)'t'
                && header[10] == (byte)' ' && header[11] == (byte)' ';

            return isQuickTime
                ? (".mov", ChatMediaKinds.Video, "video/quicktime")
                : (".mp4", ChatMediaKinds.Video, "video/mp4");
        }

        return null;
    }
}
