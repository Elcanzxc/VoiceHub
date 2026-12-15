namespace VoiceHub.Server.Data.Entities;

/// <summary>
/// Одноразовый 6-значный код подтверждения почты (хранится только SHA-256 хеш кода).
/// </summary>
public sealed class EmailVerificationCodeEntity
{
    public Guid Id { get; set; }

    public required string Email { get; set; }

    public required string CodeHash { get; set; }

    public DateTimeOffset ExpiresAtUtc { get; set; }

    public int AttemptCount { get; set; }

    public bool Consumed { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }
}
