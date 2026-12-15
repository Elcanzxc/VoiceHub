namespace VoiceHub.Server.Services;

/// <summary>
/// Безопасная загрузка пользовательских аватарок и обложек карточки профиля с проверкой сигнатур файла (magic bytes).
/// </summary>
public sealed class ProfileMediaService(IWebHostEnvironment env)
{
    private const long MaxFileSizeBytes = 5 * 1024 * 1024;

    public async Task<(string? RelativeUrl, string? Error)> SaveImageAsync(
        IFormFile file,
        string folderName,
        string? previousRelativeUrl,
        CancellationToken ct)
    {
        if (file.Length <= 0)
        {
            return (null, "Файл пустой.");
        }

        if (file.Length > MaxFileSizeBytes)
        {
            return (null, "Максимальный размер изображения — 5 МБ.");
        }

        await using var stream = file.OpenReadStream();
        byte[] headerBuf = new byte[12];
        var readBytes = await stream.ReadAsync(headerBuf.AsMemory(0, 12), ct);

        var extension = DetectSafeImageExtension(headerBuf.AsSpan(0, readBytes));
        if (extension is null)
        {
            return (null, "Поддерживаются только изображения PNG, JPG, WebP или GIF.");
        }

        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

        var uploadDir = Path.Combine(webRoot, "uploads", folderName);
        Directory.CreateDirectory(uploadDir);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var fullPath = Path.Combine(uploadDir, fileName);

        stream.Position = 0;
        await using (var output = File.Create(fullPath))
        {
            await stream.CopyToAsync(output, ct);
        }

        DeletePreviousLocalUploadIfAny(webRoot, previousRelativeUrl);

        return ($"/uploads/{folderName}/{fileName}", null);
    }

    public void DeleteLocalUpload(string? relativeUrl)
    {
        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

        DeletePreviousLocalUploadIfAny(webRoot, relativeUrl);
    }

    private static string? DetectSafeImageExtension(ReadOnlySpan<byte> header)
    {
        if (header.Length >= 8
            && header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47)
        {
            return ".png";
        }

        if (header.Length >= 3
            && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
        {
            return ".jpg";
        }

        if (header.Length >= 12
            && header[0] == (byte)'R' && header[1] == (byte)'I'
            && header[2] == (byte)'F' && header[3] == (byte)'F'
            && header[8] == (byte)'W' && header[9] == (byte)'E'
            && header[10] == (byte)'B' && header[11] == (byte)'P')
        {
            return ".webp";
        }

        if (header.Length >= 6
            && header[0] == (byte)'G' && header[1] == (byte)'I' && header[2] == (byte)'F'
            && header[3] == (byte)'8' && (header[4] == (byte)'7' || header[4] == (byte)'9')
            && header[5] == (byte)'a')
        {
            return ".gif";
        }

        return null;
    }

    private static void DeletePreviousLocalUploadIfAny(string webRoot, string? relativeUrl)
    {
        if (string.IsNullOrWhiteSpace(relativeUrl) || !relativeUrl.StartsWith("/uploads/", StringComparison.Ordinal))
        {
            return;
        }

        var normalized = relativeUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var candidate = Path.GetFullPath(Path.Combine(webRoot, normalized));
        var uploadsRoot = Path.GetFullPath(Path.Combine(webRoot, "uploads"));

        if (candidate.StartsWith(uploadsRoot, StringComparison.OrdinalIgnoreCase) && File.Exists(candidate))
        {
            try
            {
                File.Delete(candidate);
            }
            catch (IOException)
            {
                // Не блокируем обновление профиля, если старый файл занят.
            }
        }
    }
}
