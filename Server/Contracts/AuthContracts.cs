namespace VoiceHub.Server.Contracts;

public sealed record ApiErrorResponse(string Error);

public sealed record RegisterStartRequest(string Email, string Password);

public sealed record RegisterStartResponse(
    string Email,
    int ExpiresInSeconds,
    bool SmtpConfigured,
    string? DevCodeHint);

public sealed record VerifyEmailCodeRequest(string Email, string Code);

public sealed record LoginRequest(string Login, string Password);

public sealed record UserProfileDto(
    Guid Id,
    string Email,
    string? Username,
    string DisplayName,
    string Bio,
    string AccentColor,
    string? AvatarUrl,
    string? BannerUrl,
    bool IsProfileCompleted);

public sealed record AuthSessionResponse(
    string AccessToken,
    UserProfileDto User);

public sealed record LoginResultResponse(
    bool RequiresEmailVerification,
    string? Email,
    string? DevCodeHint,
    AuthSessionResponse? Session);

public sealed record GoogleAuthStatusResponse(bool Configured);

public sealed record GoogleAuthStartResponse(
    string SessionId,
    string AuthorizationUrl);

public sealed record GoogleAuthPollResponse(
    string Status,
    AuthSessionResponse? Session,
    string? Error);

public sealed record UpdateProfileRequest(
    string Username,
    string DisplayName,
    string Bio,
    string AccentColor);
