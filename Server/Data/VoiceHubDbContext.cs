using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using VoiceHub.Server.Data.Entities;

namespace VoiceHub.Server.Data;

/// <summary>
/// Основной контекст базы данных SQLite для VoiceHub.
/// </summary>
public sealed class VoiceHubDbContext(DbContextOptions<VoiceHubDbContext> options) : DbContext(options)
{
    public DbSet<UserEntity> Users => Set<UserEntity>();

    public DbSet<EmailVerificationCodeEntity> EmailVerificationCodes => Set<EmailVerificationCodeEntity>();

    public DbSet<ServerEntity> Servers => Set<ServerEntity>();

    public DbSet<ServerMemberEntity> ServerMembers => Set<ServerMemberEntity>();

    public DbSet<ServerInviteEntity> ServerInvites => Set<ServerInviteEntity>();

    public DbSet<ChannelEntity> Channels => Set<ChannelEntity>();

    public DbSet<MessageEntity> Messages => Set<MessageEntity>();

    public DbSet<MessageAttachmentEntity> MessageAttachments => Set<MessageAttachmentEntity>();

    public DbSet<MessageReactionEntity> MessageReactions => Set<MessageReactionEntity>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder
            .Properties<DateTimeOffset>()
            .HaveConversion<DateTimeOffsetToBinaryConverter>();

        configurationBuilder
            .Properties<DateTimeOffset?>()
            .HaveConversion<DateTimeOffsetToBinaryConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<UserEntity>(entity =>
        {
            entity.ToTable("Users");
            entity.HasKey(u => u.Id);
            entity.Property(u => u.Email).HasMaxLength(256).IsRequired();
            entity.Property(u => u.Username).HasMaxLength(32);
            entity.Property(u => u.DisplayName).HasMaxLength(64).IsRequired();
            entity.Property(u => u.Bio).HasMaxLength(200);
            entity.Property(u => u.AccentColor).HasMaxLength(16);
            entity.Property(u => u.AvatarUrl).HasMaxLength(512);
            entity.Property(u => u.BannerUrl).HasMaxLength(512);
            entity.Property(u => u.GoogleSubject).HasMaxLength(128);

            entity.HasIndex(u => u.Email).IsUnique();
            entity.HasIndex(u => u.Username).IsUnique();
            entity.HasIndex(u => u.GoogleSubject).IsUnique();
        });

        modelBuilder.Entity<EmailVerificationCodeEntity>(entity =>
        {
            entity.ToTable("EmailVerificationCodes");
            entity.HasKey(c => c.Id);
            entity.Property(c => c.Email).HasMaxLength(256).IsRequired();
            entity.Property(c => c.CodeHash).HasMaxLength(128).IsRequired();
            entity.HasIndex(c => new { c.Email, c.Consumed });
        });

        modelBuilder.Entity<ServerEntity>(entity =>
        {
            entity.ToTable("Servers");
            entity.HasKey(s => s.Id);
            entity.Property(s => s.Name).HasMaxLength(64).IsRequired();
            entity.Property(s => s.AccentFrom).HasMaxLength(16).IsRequired();
            entity.Property(s => s.AccentTo).HasMaxLength(16).IsRequired();

            entity.HasOne(s => s.Owner)
                .WithMany()
                .HasForeignKey(s => s.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ServerMemberEntity>(entity =>
        {
            entity.ToTable("ServerMembers", table =>
                table.HasCheckConstraint(
                    "CK_ServerMembers_Role",
                    "Role IN ('owner', 'admin', 'member')"));

            entity.HasKey(m => new { m.ServerId, m.UserId });
            entity.Property(m => m.Role).HasMaxLength(16).IsRequired();

            entity.HasOne(m => m.Server)
                .WithMany(s => s.Members)
                .HasForeignKey(m => m.ServerId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(m => m.User)
                .WithMany(u => u.Memberships)
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ServerInviteEntity>(entity =>
        {
            entity.ToTable("ServerInvites");
            entity.HasKey(i => i.Id);
            entity.Property(i => i.Code).HasMaxLength(24).IsRequired();
            entity.HasIndex(i => i.Code).IsUnique();

            entity.HasOne(i => i.Server)
                .WithMany(s => s.Invites)
                .HasForeignKey(i => i.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ChannelEntity>(entity =>
        {
            entity.ToTable("Channels", table =>
                table.HasCheckConstraint(
                    "CK_Channels_Kind",
                    "Kind IN ('text', 'voice')"));

            entity.HasKey(c => c.Id);
            entity.Property(c => c.Name).HasMaxLength(64).IsRequired();
            entity.Property(c => c.Kind).HasMaxLength(16).IsRequired();
            entity.HasIndex(c => new { c.ServerId, c.Position });

            entity.HasOne(c => c.Server)
                .WithMany(s => s.Channels)
                .HasForeignKey(c => c.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<MessageEntity>(entity =>
        {
            entity.ToTable("Messages");
            entity.HasKey(m => m.Id);
            entity.Property(m => m.Content).HasMaxLength(4000).IsRequired();
            entity.HasIndex(m => new { m.ChannelId, m.CreatedAtUtc });
            entity.HasIndex(m => new { m.ChannelId, m.IsPinned });

            entity.HasOne(m => m.Channel)
                .WithMany(c => c.Messages)
                .HasForeignKey(m => m.ChannelId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(m => m.Author)
                .WithMany()
                .HasForeignKey(m => m.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(m => m.ReplyToMessage)
                .WithMany()
                .HasForeignKey(m => m.ReplyToMessageId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<MessageAttachmentEntity>(entity =>
        {
            entity.ToTable("MessageAttachments", table =>
                table.HasCheckConstraint(
                    "CK_MessageAttachments_MediaKind",
                    "MediaKind IN ('image', 'video')"));

            entity.HasKey(a => a.Id);
            entity.Property(a => a.FileUrl).HasMaxLength(512).IsRequired();
            entity.Property(a => a.FileName).HasMaxLength(256).IsRequired();
            entity.Property(a => a.MediaKind).HasMaxLength(16).IsRequired();
            entity.Property(a => a.MimeType).HasMaxLength(64).IsRequired();

            entity.HasOne(a => a.Message)
                .WithMany(m => m.Attachments)
                .HasForeignKey(a => a.MessageId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<MessageReactionEntity>(entity =>
        {
            entity.ToTable("MessageReactions", table =>
                table.HasCheckConstraint(
                    "CK_MessageReactions_Key",
                    "ReactionKey IN ('heart', 'fire', 'like', 'laugh', 'wow', 'check')"));

            entity.HasKey(r => new { r.MessageId, r.UserId, r.ReactionKey });
            entity.Property(r => r.ReactionKey).HasMaxLength(16).IsRequired();

            entity.HasOne(r => r.Message)
                .WithMany(m => m.Reactions)
                .HasForeignKey(r => r.MessageId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(r => r.User)
                .WithMany()
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
