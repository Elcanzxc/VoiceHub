namespace VoiceHub.Server.Data.Entities;

/// <summary>
/// Учётная запись пользователя VoiceHub (поддерживает вход по Email + пароль и через Google OAuth).
/// </summary>
public sealed class UserEntity
{
    public Guid Id { get; set; }

    public required string Email { get; set; }

    public bool EmailVerified { get; set; }

    public string? PasswordHash { get; set; }

    public string? GoogleSubject { get; set; }

    public string? Username { get; set; }

    public required string DisplayName { get; set; }

    public string Bio { get; set; } = string.Empty;

    public string AccentColor { get; set; } = "#38BDF8";

    public string? AvatarUrl { get; set; }

    public string? BannerUrl { get; set; }

    public bool IsProfileCompleted { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public ICollection<ServerMemberEntity> Memberships { get; set; } = [];
}
