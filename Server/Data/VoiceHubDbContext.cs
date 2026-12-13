using Microsoft.EntityFrameworkCore;

namespace VoiceHub.Server.Data;

/// <summary>
/// Основной контекст базы данных SQLite для VoiceHub.
/// Таблицы добавляются по мере реализации следующих итераций через EF Core Migrations.
/// </summary>
public sealed class VoiceHubDbContext(DbContextOptions<VoiceHubDbContext> options) : DbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
    }
}
