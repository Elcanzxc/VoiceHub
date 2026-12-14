using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Configuration;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Hubs;
using VoiceRoomHub = VoiceHub.Server.Hubs.VoiceHub;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=voicehub.db;Foreign Keys=True;Pooling=True";

builder.Services.AddSingleton<SqlitePragmaInterceptor>();
builder.Services.AddDbContext<VoiceHubDbContext>((sp, options) =>
    options.UseSqlite(connectionString)
        .AddInterceptors(sp.GetRequiredService<SqlitePragmaInterceptor>()));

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
    await db.Database.EnsureCreatedAsync();
}

app.UseCors();
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/health", () =>
    Results.Ok(new HealthResponse(
        Status: "ok",
        Service: "VoiceHub.Server",
        TimestampUtc: DateTimeOffset.UtcNow)));

app.MapHub<ChatHub>("/hubs/chat");
app.MapHub<VoiceRoomHub>("/hubs/voice");

app.Run();
