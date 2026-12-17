using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.IdentityModel.Tokens;
using VoiceHub.Server.Configuration;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Data.Entities;
using VoiceHub.Server.Endpoints;
using VoiceHub.Server.Hubs;
using VoiceHub.Server.Services;
using VoiceRoomHub = VoiceHub.Server.Hubs.VoiceHub;

var builder = WebApplication.CreateBuilder(args);

builder.Configuration
    .AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true)
    .AddEnvironmentVariables();

var webRootPath = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
Directory.CreateDirectory(Path.Combine(webRootPath, "uploads", "avatars"));
Directory.CreateDirectory(Path.Combine(webRootPath, "uploads", "banners"));
Directory.CreateDirectory(Path.Combine(webRootPath, "uploads", "chat"));

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=voicehub.db;Foreign Keys=True;Pooling=True";

builder.Services.Configure<AuthSettings>(builder.Configuration.GetSection(AuthSettings.SectionName));
builder.Services.Configure<SmtpSettings>(builder.Configuration.GetSection(SmtpSettings.SectionName));
builder.Services.Configure<LiveKitSettings>(builder.Configuration.GetSection(LiveKitSettings.SectionName));

builder.Services.AddHttpClient();
builder.Services.AddSingleton<SqlitePragmaInterceptor>();
builder.Services.AddDbContext<VoiceHubDbContext>((sp, options) =>
    options.UseSqlite(connectionString)
        .AddInterceptors(sp.GetRequiredService<SqlitePragmaInterceptor>()));

builder.Services.AddSingleton<IPasswordHasher<UserEntity>, PasswordHasher<UserEntity>>();
builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddScoped<EmailVerificationService>();
builder.Services.AddSingleton<GoogleOAuthService>();
builder.Services.AddSingleton<ProfileMediaService>();
builder.Services.AddSingleton<PresenceTracker>();
builder.Services.AddSingleton<VoicePresenceTracker>();
builder.Services.AddSingleton<LiveKitTokenService>();
builder.Services.AddSingleton<ChatMediaService>();
builder.Services.AddScoped<ChatMessageService>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer();

builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<JwtTokenService>((options, jwtService) =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtService.Issuer,
            ValidAudience = jwtService.Audience,
            IssuerSigningKey = jwtService.SigningKey,
            ClockSkew = TimeSpan.FromMinutes(1)
        };

        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                if (!string.IsNullOrEmpty(accessToken)
                    && context.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                {
                    context.Token = accessToken;
                }

                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddSignalR();

var corsSettings = builder.Configuration
    .GetSection(CorsSettings.SectionName)
    .Get<CorsSettings>() ?? new CorsSettings();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(corsSettings.AllowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<VoiceHubDbContext>();
    await db.Database.MigrateAsync();
}

var fileProvider = new PhysicalFileProvider(webRootPath);

app.UseCors();
app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = fileProvider });
app.UseStaticFiles(new StaticFileOptions { FileProvider = fileProvider });
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () =>
    Results.Ok(new HealthResponse(
        Status: "ok",
        Service: "VoiceHub.Server",
        TimestampUtc: DateTimeOffset.UtcNow)));

app.MapAuthEndpoints();
app.MapProfileEndpoints();
app.MapWorkspaceEndpoints();
app.MapChannelEndpoints();
app.MapChatEndpoints();
app.MapVoiceEndpoints();

app.MapHub<ChatHub>("/hubs/chat");
app.MapHub<VoiceRoomHub>("/hubs/voice");

app.Run();
