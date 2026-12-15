using System.Net.Mail;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;
using VoiceHub.Server.Services;

namespace VoiceHub.Server.Endpoints;

/// <summary>
/// Эндпоинты регистрации по любой почте (с 6-значным кодом), входа по логину/почте и Google OAuth 2.0.
/// </summary>
public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth");

        group.AddEndpointFilter(async (context, next) =>
        {
            try
            {
                return await next(context);
            }
            catch (EmailDeliveryException ex)
            {
                return Results.Json(
                    new ApiErrorResponse(ex.Message),
                    statusCode: StatusCodes.Status503ServiceUnavailable);
            }
        });

        group.MapPost("/register/start", StartRegisterAsync);
        group.MapPost("/register/verify", VerifyEmailAsync);
        group.MapPost("/login", LoginAsync);
        group.MapGet("/me", GetCurrentUserAsync).RequireAuthorization();

        group.MapGet("/google/status", (GoogleOAuthService google) =>
            Results.Ok(new GoogleAuthStatusResponse(google.IsConfigured)));

        group.MapPost("/google/start", (GoogleOAuthService google) =>
        {
            if (!google.IsConfigured)
            {
                return Results.BadRequest(new ApiErrorResponse(
                    "Вход через Google ещё не настроен: укажите Auth:Google:ClientId и ClientSecret в Server/appsettings.Local.json."));
            }

            return Results.Ok(google.StartSession());
        });

        group.MapGet("/google/callback", async (
            string? code,
            string? state,
            string? error,
            VoiceHubDbContext db,
            JwtTokenService jwtService,
            GoogleOAuthService google,
            CancellationToken ct) =>
        {
            var html = await google.HandleCallbackAsync(db, jwtService, code, state, error, ct);
            return Results.Content(html, "text/html; charset=utf-8");
        });

        group.MapGet("/google/poll/{sessionId}", (string sessionId, GoogleOAuthService google) =>
            Results.Ok(google.PollSession(sessionId)));
    }

    private static async Task<IResult> StartRegisterAsync(
        RegisterStartRequest request,
        VoiceHubDbContext db,
        IPasswordHasher<UserEntity> passwordHasher,
        EmailVerificationService emailVerifier,
        CancellationToken ct)
    {
        var normalizedEmail = NormalizeAndValidateEmail(request.Email);
        if (normalizedEmail is null)
        {
            return Results.BadRequest(new ApiErrorResponse("Введите корректный адрес электронной почты."));
        }

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 6)
        {
            return Results.BadRequest(new ApiErrorResponse("Пароль должен содержать не менее 6 символов."));
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail, ct);
        if (user is not null && user.EmailVerified && !string.IsNullOrEmpty(user.PasswordHash))
        {
            return Results.Conflict(new ApiErrorResponse(
                "Эта почта уже зарегистрирована. Переключитесь на вкладку входа."));
        }

        if (user is null)
        {
            var defaultDisplay = normalizedEmail.Split('@')[0];
            user = new UserEntity
            {
                Id = Guid.NewGuid(),
                Email = normalizedEmail,
                EmailVerified = false,
                DisplayName = defaultDisplay.Length > 32 ? defaultDisplay[..32] : defaultDisplay,
                IsProfileCompleted = false,
                CreatedAtUtc = DateTimeOffset.UtcNow
            };
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
            db.Users.Add(user);
        }
        else
        {
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password);
        }

        await db.SaveChangesAsync(ct);

        var devHint = await emailVerifier.IssueAndSendCodeAsync(db, normalizedEmail, ct);
        return Results.Ok(new RegisterStartResponse(
            Email: normalizedEmail,
            ExpiresInSeconds: EmailVerificationService.CodeExpirySeconds,
            SmtpConfigured: devHint is null,
            DevCodeHint: devHint));
    }

    private static async Task<IResult> VerifyEmailAsync(
        VerifyEmailCodeRequest request,
        VoiceHubDbContext db,
        EmailVerificationService emailVerifier,
        JwtTokenService jwtService,
        CancellationToken ct)
    {
        var normalizedEmail = NormalizeAndValidateEmail(request.Email);
        if (normalizedEmail is null)
        {
            return Results.BadRequest(new ApiErrorResponse("Некорректный адрес почты."));
        }

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail, ct);
        if (user is null)
        {
            return Results.NotFound(new ApiErrorResponse("Аккаунт с такой почтой не найден."));
        }

        var (ok, errorMessage) = await emailVerifier.VerifyCodeAsync(db, normalizedEmail, request.Code, ct);
        if (!ok)
        {
            return Results.BadRequest(new ApiErrorResponse(errorMessage ?? "Неверный код подтверждения."));
        }

        user.EmailVerified = true;
        await db.SaveChangesAsync(ct);

        var token = jwtService.CreateAccessToken(user);
        return Results.Ok(new AuthSessionResponse(token, WorkspaceMapper.ToProfileDto(user)));
    }

    private static async Task<IResult> LoginAsync(
        LoginRequest request,
        VoiceHubDbContext db,
        IPasswordHasher<UserEntity> passwordHasher,
        EmailVerificationService emailVerifier,
        JwtTokenService jwtService,
        CancellationToken ct)
    {
        var rawLogin = request.Login?.Trim().ToLowerInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(rawLogin) || string.IsNullOrEmpty(request.Password))
        {
            return Results.BadRequest(new ApiErrorResponse("Введите почту (или логин) и пароль."));
        }

        var usernameCandidate = rawLogin.TrimStart('@');
        var user = await db.Users.FirstOrDefaultAsync(
            u => u.Email == rawLogin || (u.Username != null && u.Username == usernameCandidate),
            ct);

        if (user is null)
        {
            return Results.Unauthorized();
        }

        if (string.IsNullOrEmpty(user.PasswordHash))
        {
            return Results.BadRequest(new ApiErrorResponse(
                "Этот аккаунт создан через Google. Войдите кнопкой Google или задайте пароль через регистрацию на эту почту."));
        }

        var verifyResult = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verifyResult == PasswordVerificationResult.Failed)
        {
            return Results.BadRequest(new ApiErrorResponse("Неверный логин/почта или пароль."));
        }

        if (!user.EmailVerified)
        {
            var devHint = await emailVerifier.IssueAndSendCodeAsync(db, user.Email, ct);
            return Results.Ok(new LoginResultResponse(
                RequiresEmailVerification: true,
                Email: user.Email,
                DevCodeHint: devHint,
                Session: null));
        }

        var token = jwtService.CreateAccessToken(user);
        var session = new AuthSessionResponse(token, WorkspaceMapper.ToProfileDto(user));
        return Results.Ok(new LoginResultResponse(
            RequiresEmailVerification: false,
            Email: user.Email,
            DevCodeHint: null,
            Session: session));
    }

    private static async Task<IResult> GetCurrentUserAsync(
        ClaimsPrincipal principal,
        VoiceHubDbContext db,
        CancellationToken ct)
    {
        if (!principal.TryGetUserId(out var userId))
        {
            return Results.Unauthorized();
        }

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        return user is null
            ? Results.Unauthorized()
            : Results.Ok(WorkspaceMapper.ToProfileDto(user));
    }

    private static string? NormalizeAndValidateEmail(string? rawEmail)
    {
        if (string.IsNullOrWhiteSpace(rawEmail))
        {
            return null;
        }

        var candidate = rawEmail.Trim().ToLowerInvariant();
        if (!MailAddress.TryCreate(candidate, out var parsed)
            || !parsed.Host.Contains('.', StringComparison.Ordinal))
        {
            return null;
        }

        return candidate;
    }
}
