using Microsoft.EntityFrameworkCore;
using VoiceHub.Server.Contracts;
using VoiceHub.Server.Data;
using VoiceHub.Server.Hubs;
using VoiceRoomHub = VoiceHub.Server.Hubs.VoiceHub;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=voicehub.db";

builder.Services.AddDbContext<VoiceHubDbContext>(options =>
    options.UseSqlite(connectionString));

builder.Services.AddSignalR();

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:3000"];

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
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
