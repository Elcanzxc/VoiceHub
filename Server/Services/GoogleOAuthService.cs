using System.Collections.Concurrent;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using VoiceHub.Server.Configuration;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Серверный координатор входа через Google OAuth 2.0 (PKCE + системный браузер) для десктопного клиента.
/// </summary>
public sealed class GoogleOAuthService(
    IOptions<AuthSettings> authOptions,
    IHttpClientFactory httpClientFactory)
{
    private static readonly TimeSpan SessionTtl = TimeSpan.FromMinutes(5);
    private readonly GoogleOAuthSettings _google = authOptions.Value.Google;
    private readonly ConcurrentDictionary<string, PendingGoogleSession> _sessions = new();

    public bool IsConfigured => _google.IsConfigured;

    public GoogleAuthStartResponse StartSession()
    {
        CleanupExpiredSessions();

        var sessionId = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        var state = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
        var codeVerifier = Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        var challengeBytes = SHA256.HashData(Encoding.ASCII.GetBytes(codeVerifier));
        var codeChallenge = Base64UrlEncode(challengeBytes);

        _sessions[sessionId] = new PendingGoogleSession
        {
            SessionId = sessionId,
            State = state,
            CodeVerifier = codeVerifier,
            ExpiresAtUtc = DateTimeOffset.UtcNow.Add(SessionTtl)
        };

        var query = new Dictionary<string, string?>
        {
            ["client_id"] = _google.ClientId,
            ["redirect_uri"] = _google.RedirectUri,
            ["response_type"] = "code",
            ["scope"] = "openid email profile",
            ["state"] = state,
            ["code_challenge"] = codeChallenge,
            ["code_challenge_method"] = "S256",
            ["prompt"] = "select_account"
        };

        var queryString = string.Join(
            "&",
            query.Select(kvp => $"{Uri.EscapeDataString(kvp.Key)}={Uri.EscapeDataString(kvp.Value ?? string.Empty)}"));

        return new GoogleAuthStartResponse(
            SessionId: sessionId,
            AuthorizationUrl: $"https://accounts.google.com/o/oauth2/v2/auth?{queryString}");
    }

    public GoogleAuthPollResponse PollSession(string sessionId)
    {
        CleanupExpiredSessions();

        if (!_sessions.TryGetValue(sessionId, out var pending))
        {
            return new GoogleAuthPollResponse("failed", null, "Сессия входа через Google истекла.");
        }

        if (pending.Status == "completed" && pending.Result is not null)
        {
            _sessions.TryRemove(sessionId, out _);
            return new GoogleAuthPollResponse("completed", pending.Result, null);
        }

        if (pending.Status == "failed")
        {
            _sessions.TryRemove(sessionId, out _);
            return new GoogleAuthPollResponse("failed", null, pending.Error ?? "Вход через Google отменён.");
        }

        return new GoogleAuthPollResponse("pending", null, null);
    }

    public async Task<string> HandleCallbackAsync(
        VoiceHubDbContext db,
        JwtTokenService jwtService,
        string? code,
        string? state,
        string? error,
        CancellationToken ct)
    {
        CleanupExpiredSessions();

        var pending = _sessions.Values.FirstOrDefault(s => s.State == state);
        if (pending is null)
        {
            return BuildCallbackHtml(false, "Сессия входа не найдена или истекла. Запустите вход из приложения заново.");
        }

        if (!string.IsNullOrWhiteSpace(error) || string.IsNullOrWhiteSpace(code))
        {
            pending.Error = "Вход через Google был отменён.";
            pending.Status = "failed";
            return BuildCallbackHtml(false, "Вход через Google отменён. Можете закрыть вкладку.");
        }

        try
        {
            var http = httpClientFactory.CreateClient();
            using var tokenResponse = await http.PostAsync(
                "https://oauth2.googleapis.com/token",
                new FormUrlEncodedContent(new Dictionary<string, string>
                {
                    ["client_id"] = _google.ClientId,
                    ["client_secret"] = _google.ClientSecret,
                    ["code"] = code,
                    ["code_verifier"] = pending.CodeVerifier,
                    ["grant_type"] = "authorization_code",
                    ["redirect_uri"] = _google.RedirectUri
                }),
                ct);

            if (!tokenResponse.IsSuccessStatusCode)
            {
                pending.Error = "Не удалось обменять код авторизации Google.";
                pending.Status = "failed";
                return BuildCallbackHtml(false, "Ошибка обмена токена Google. Проверьте ClientId, ClientSecret и RedirectUri.");
            }

            var tokenPayload = await tokenResponse.Content.ReadFromJsonAsync<GoogleTokenPayload>(cancellationToken: ct);
            if (string.IsNullOrWhiteSpace(tokenPayload?.AccessToken))
            {
                pending.Error = "Google не вернул access_token.";
                pending.Status = "failed";
                return BuildCallbackHtml(false, "Google не вернул токен доступа.");
            }

            using var userReq = new HttpRequestMessage(HttpMethod.Get, "https://openidconnect.googleapis.com/v1/userinfo");
            userReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tokenPayload.AccessToken);
            using var userResp = await http.SendAsync(userReq, ct);
            var info = await userResp.Content.ReadFromJsonAsync<GoogleUserInfoPayload>(cancellationToken: ct);

            if (info is null || string.IsNullOrWhiteSpace(info.Sub) || string.IsNullOrWhiteSpace(info.Email) || !info.EmailVerified)
            {
                pending.Error = "Google-аккаунт не содержит подтверждённого email.";
                pending.Status = "failed";
                return BuildCallbackHtml(false, "У Google-аккаунта нет подтверждённого email.");
            }

            var normalizedEmail = info.Email.Trim().ToLowerInvariant();
            var user = await db.Users.FirstOrDefaultAsync(
                u => u.GoogleSubject == info.Sub || u.Email == normalizedEmail,
                ct);

            if (user is null)
            {
                var fallbackName = string.IsNullOrWhiteSpace(info.Name)
                    ? normalizedEmail.Split('@')[0]
                    : info.Name.Trim();

                user = new UserEntity
                {
                    Id = Guid.NewGuid(),
                    Email = normalizedEmail,
                    EmailVerified = true,
                    GoogleSubject = info.Sub,
                    DisplayName = fallbackName.Length > 32 ? fallbackName[..32] : fallbackName,
                    AvatarUrl = info.Picture,
                    IsProfileCompleted = false,
                    CreatedAtUtc = DateTimeOffset.UtcNow
                };
                db.Users.Add(user);
            }
            else
            {
                user.GoogleSubject ??= info.Sub;
                user.EmailVerified = true;
                if (string.IsNullOrWhiteSpace(user.AvatarUrl) && !string.IsNullOrWhiteSpace(info.Picture))
                {
                    user.AvatarUrl = info.Picture;
                }
            }

            await db.SaveChangesAsync(ct);

            var jwt = jwtService.CreateAccessToken(user);
            pending.Result = new AuthSessionResponse(jwt, WorkspaceMapper.ToProfileDto(user));
            pending.Status = "completed";

            return BuildCallbackHtml(true, "Вход выполнен! Вернитесь в окно приложения — эту вкладку браузера можно закрыть.");
        }
        catch (Exception)
        {
            pending.Error = "Ошибка соединения с серверами Google.";
            pending.Status = "failed";
            return BuildCallbackHtml(false, "Не удалось завершить вход через Google.");
        }
    }

    private void CleanupExpiredSessions()
    {
        var now = DateTimeOffset.UtcNow;
        foreach (var kvp in _sessions)
        {
            if (kvp.Value.ExpiresAtUtc < now)
            {
                _sessions.TryRemove(kvp.Key, out _);
            }
        }
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static string BuildCallbackHtml(bool ok, string message)
    {
        var accent = ok ? "#34d399" : "#fb7185";
        var title = ok ? "Готово" : "Ошибка входа";
        return $$"""
            <!doctype html>
            <html lang="ru">
            <head>
              <meta charset="utf-8" />
              <title>VoiceHub — {{title}}</title>
              <style>
                body { margin:0; min-height:100vh; display:grid; place-items:center; background:#070a18; color:#f0f9ff; font-family:system-ui,-apple-system,sans-serif; }
                .card { max-width:420px; padding:32px; border-radius:24px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.18); text-align:center; }
                .dot { width:12px; height:12px; border-radius:999px; background:{{accent}}; margin:0 auto 16px; box-shadow:0 0 18px {{accent}}; }
                h1 { font-size:20px; margin:0 0 10px; }
                p { font-size:14px; line-height:1.5; color:rgba(224,242,254,0.82); margin:0; }
              </style>
            </head>
            <body>
              <div class="card">
                <div class="dot"></div>
                <h1>{{title}}</h1>
                <p>{{message}}</p>
              </div>
            </body>
            </html>
            """;
    }

    private sealed class PendingGoogleSession
    {
        public required string SessionId { get; init; }
        public required string State { get; init; }
        public required string CodeVerifier { get; init; }
        public required DateTimeOffset ExpiresAtUtc { get; init; }
        public string Status { get; set; } = "pending";
        public AuthSessionResponse? Result { get; set; }
        public string? Error { get; set; }
    }

    private sealed record GoogleTokenPayload(
        [property: JsonPropertyName("access_token")] string? AccessToken);

    private sealed record GoogleUserInfoPayload(
        [property: JsonPropertyName("sub")] string? Sub,
        [property: JsonPropertyName("email")] string? Email,
        [property: JsonPropertyName("email_verified")] bool EmailVerified,
        [property: JsonPropertyName("name")] string? Name,
        [property: JsonPropertyName("picture")] string? Picture);
}
