using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using VoiceHub.Server.Configuration;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Services;

/// <summary>
/// Генерация и проверка JWT-токенов для REST API и SignalR-хабов.
/// </summary>
public sealed class JwtTokenService
{
    private readonly AuthSettings _settings;
    private readonly SymmetricSecurityKey _signingKey;

    public JwtTokenService(IOptions<AuthSettings> options, IHostEnvironment env)
    {
        _settings = options.Value;
        var keyBytes = ResolveSigningKeyBytes(_settings.JwtSecret, env.ContentRootPath);
        _signingKey = new SymmetricSecurityKey(keyBytes);
    }

    public SymmetricSecurityKey SigningKey => _signingKey;

    public string Issuer => _settings.JwtIssuer;

    public string Audience => _settings.JwtAudience;

    public string CreateAccessToken(UserEntity user)
    {
        var now = DateTime.UtcNow;
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = _settings.JwtIssuer,
            Audience = _settings.JwtAudience,
            NotBefore = now,
            IssuedAt = now,
            Expires = now.AddDays(Math.Clamp(_settings.TokenLifetimeDays, 1, 90)),
            Claims = new Dictionary<string, object>
            {
                [JwtRegisteredClaimNames.Sub] = user.Id.ToString(),
                [JwtRegisteredClaimNames.Email] = user.Email,
                [JwtRegisteredClaimNames.Jti] = Guid.NewGuid().ToString("N")
            },
            SigningCredentials = new SigningCredentials(_signingKey, SecurityAlgorithms.HmacSha256)
        };

        return new JsonWebTokenHandler().CreateToken(descriptor);
    }

    private static byte[] ResolveSigningKeyBytes(string configuredSecret, string contentRootPath)
    {
        if (!string.IsNullOrWhiteSpace(configuredSecret))
        {
            var raw = Encoding.UTF8.GetBytes(configuredSecret.Trim());
            if (raw.Length >= 32)
            {
                return raw;
            }

            return SHA256.HashData(raw);
        }

        var localSecretFile = Path.Combine(contentRootPath, ".jwt.secret");
        if (File.Exists(localSecretFile))
        {
            var stored = File.ReadAllText(localSecretFile).Trim();
            if (!string.IsNullOrWhiteSpace(stored))
            {
                return Convert.FromBase64String(stored);
            }
        }

        var generated = RandomNumberGenerator.GetBytes(64);
        File.WriteAllText(localSecretFile, Convert.ToBase64String(generated));
        return generated;
    }
}

public static class ClaimsPrincipalExtensions
{
    public static bool TryGetUserId(this ClaimsPrincipal principal, out Guid userId)
    {
        var raw = principal.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);

        return Guid.TryParse(raw, out userId);
    }
}
