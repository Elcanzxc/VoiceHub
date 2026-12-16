using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using VoiceHub.Server.Configuration;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Выпуск, отправка по SMTP (с поддержкой любых действующих и временных почт) и проверка 6-значных кодов.
/// </summary>
public sealed class EmailVerificationService(
    IOptions<SmtpSettings> smtpOptions,
    IHostEnvironment environment,
    ILogger<EmailVerificationService> logger)
{
    public const int CodeExpirySeconds = 900;
    private const int MaxVerificationAttempts = 5;

    private readonly SmtpSettings _smtp = smtpOptions.Value;

    public bool IsSmtpConfigured => _smtp.IsConfigured;

    public async Task<string?> IssueAndSendCodeAsync(
        VoiceHubDbContext db,
        string normalizedEmail,
        CancellationToken ct)
    {
        var activeCodes = await db.EmailVerificationCodes
            .Where(c => c.Email == normalizedEmail && !c.Consumed)
            .ToListAsync(ct);

        foreach (var existing in activeCodes)
        {
            existing.Consumed = true;
        }

        var plainCode = RandomNumberGenerator.GetInt32(100_000, 1_000_000).ToString();
        var now = DateTimeOffset.UtcNow;

        db.EmailVerificationCodes.Add(new EmailVerificationCodeEntity
        {
            Id = Guid.NewGuid(),
            Email = normalizedEmail,
            CodeHash = ComputeCodeHash(normalizedEmail, plainCode),
            ExpiresAtUtc = now.AddSeconds(CodeExpirySeconds),
            AttemptCount = 0,
            Consumed = false,
            CreatedAtUtc = now
        });

        await db.SaveChangesAsync(ct);

        if (_smtp.IsConfigured)
        {
            try
            {
                await SendSmtpEmailAsync(normalizedEmail, plainCode, ct);
                return null;
            }
            catch (Exception ex) when (ex is SmtpException or IOException or InvalidOperationException)
            {
                logger.LogError(
                    ex,
                    "Не удалось отправить код на {Email} через SMTP {Host}:{Port}",
                    normalizedEmail,
                    _smtp.Host,
                    _smtp.Port);

                if (!environment.IsDevelopment())
                {
                    throw new EmailDeliveryException(
                        "Не удалось отправить письмо с кодом. Попробуйте позже или сообщите владельцу сервера.",
                        ex);
                }
            }
        }

        if (environment.IsDevelopment())
        {
            logger.LogWarning(
                "[DEV EMAIL VERIFICATION] Код подтверждения для {Email}: {Code} (SMTP не настроен или недоступен)",
                normalizedEmail,
                plainCode);
            return plainCode;
        }

        throw new EmailDeliveryException(
            "Отправка писем на сервере не настроена. Заполните секцию Smtp в appsettings.Local.json.");
    }

    public async Task<(bool Success, string? ErrorMessage)> VerifyCodeAsync(
        VoiceHubDbContext db,
        string normalizedEmail,
        string rawCode,
        CancellationToken ct)
    {
        var cleanedCode = (rawCode ?? string.Empty).Trim().Replace(" ", string.Empty);
        if (cleanedCode.Length != 6 || !cleanedCode.All(char.IsAsciiDigit))
        {
            return (false, "Введите 6-значный цифровой код из письма.");
        }

        var record = await db.EmailVerificationCodes
            .Where(c => c.Email == normalizedEmail && !c.Consumed)
            .OrderByDescending(c => c.CreatedAtUtc)
            .FirstOrDefaultAsync(ct);

        if (record is null || record.ExpiresAtUtc < DateTimeOffset.UtcNow)
        {
            return (false, "Срок действия кода истёк. Запросите новый код.");
        }

        record.AttemptCount++;
        if (record.AttemptCount > MaxVerificationAttempts)
        {
            record.Consumed = true;
            await db.SaveChangesAsync(ct);
            return (false, "Слишком много неверных попыток. Отправьте новый код.");
        }

        var expectedBytes = Convert.FromHexString(record.CodeHash);
        var actualBytes = Convert.FromHexString(ComputeCodeHash(normalizedEmail, cleanedCode));

        if (!CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes))
        {
            await db.SaveChangesAsync(ct);
            return (false, "Неверный код подтверждения.");
        }

        record.Consumed = true;
        await db.SaveChangesAsync(ct);
        return (true, null);
    }

    private async Task SendSmtpEmailAsync(string toEmail, string code, CancellationToken ct)
    {
        using var client = new SmtpClient(_smtp.Host, _smtp.Port)
        {
            EnableSsl = _smtp.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network
        };

        if (!string.IsNullOrWhiteSpace(_smtp.Username))
        {
            client.Credentials = new NetworkCredential(_smtp.Username, _smtp.Password);
        }

        using var message = new MailMessage
        {
            From = new MailAddress(_smtp.FromEmail, _smtp.FromName, Encoding.UTF8),
            Subject = $"{code} — ваш код подтверждения в {_smtp.FromName}",
            SubjectEncoding = Encoding.UTF8,
            BodyEncoding = Encoding.UTF8,
            IsBodyHtml = false,
            Body = $"Ваш 6-значный код для входа и регистрации: {code}\nКод действует 15 минут."
        };
        message.To.Add(new MailAddress(toEmail));

        await client.SendMailAsync(message, ct);
    }

    private static string ComputeCodeHash(string email, string code)
    {
        var bytes = Encoding.UTF8.GetBytes($"{email}:{code}");
        return Convert.ToHexString(SHA256.HashData(bytes));
    }
}
