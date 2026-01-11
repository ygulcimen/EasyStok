using Microsoft.EntityFrameworkCore;
using StokSync.Core.Entities;

namespace StokSync.Infrastructure.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users { get; set; }
    public DbSet<Product> Products { get; set; }
    public DbSet<ProductMapping> ProductMappings { get; set; }
    public DbSet<PlatformConnection> PlatformConnections { get; set; }
    public DbSet<Order> Orders { get; set; }
    public DbSet<OrderItem> OrderItems { get; set; }
    public DbSet<Subscription> Subscriptions { get; set; }
    public DbSet<SyncLog> SyncLogs { get; set; }
    public DbSet<AuditLog> AuditLogs { get; set; }
    public DbSet<StockMovement> StockMovements { get; set; }
    public DbSet<StockAlert> StockAlerts { get; set; }
    public DbSet<UserRecentProduct> UserRecentProducts { get; set; }
    public DbSet<TelegramConversationState> TelegramConversationStates { get; set; }
    public DbSet<ProcessedOrder> ProcessedOrders { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User configuration
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(e => e.Email).IsUnique();
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
        });

        // Product configuration
        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasIndex(e => new { e.UserId, e.MasterSKU }).IsUnique();
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(p => p.User)
                .WithMany(u => u.Products)
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ProductMapping configuration
        modelBuilder.Entity<ProductMapping>(entity =>
        {
            entity.HasIndex(e => new { e.PlatformConnectionId, e.PlatformProductId }).IsUnique();
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(pm => pm.Product)
                .WithMany(p => p.ProductMappings)
                .HasForeignKey(pm => pm.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(pm => pm.PlatformConnection)
                .WithMany(pc => pc.ProductMappings)
                .HasForeignKey(pm => pm.PlatformConnectionId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // PlatformConnection configuration
        modelBuilder.Entity<PlatformConnection>(entity =>
        {
            entity.HasIndex(e => new { e.UserId, e.PlatformType }).IsUnique();
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(pc => pc.User)
                .WithMany(u => u.PlatformConnections)
                .HasForeignKey(pc => pc.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Order configuration
        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasIndex(e => new { e.PlatformConnectionId, e.PlatformOrderId }).IsUnique();
            entity.HasIndex(e => e.OrderDate);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(o => o.User)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(o => o.PlatformConnection)
                .WithMany(pc => pc.Orders)
                .HasForeignKey(o => o.PlatformConnectionId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // OrderItem configuration
        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(oi => oi.Order)
                .WithMany(o => o.OrderItems)
                .HasForeignKey(oi => oi.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(oi => oi.Product)
                .WithMany(p => p.OrderItems)
                .HasForeignKey(oi => oi.ProductId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Subscription configuration
        modelBuilder.Entity<Subscription>(entity =>
        {
            entity.HasIndex(e => e.UserId);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(s => s.User)
                .WithMany(u => u.Subscriptions)
                .HasForeignKey(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // SyncLog configuration
        modelBuilder.Entity<SyncLog>(entity =>
        {
            entity.HasIndex(e => e.SyncedAt);
            entity.HasIndex(e => new { e.UserId, e.SyncedAt });
            entity.Property(e => e.SyncedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(sl => sl.User)
                .WithMany(u => u.SyncLogs)
                .HasForeignKey(sl => sl.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(sl => sl.Product)
                .WithMany(p => p.SyncLogs)
                .HasForeignKey(sl => sl.ProductId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // AuditLog configuration
        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasIndex(e => e.Timestamp);
            entity.HasIndex(e => new { e.UserId, e.Timestamp });
            entity.HasIndex(e => e.Action);
            entity.Property(e => e.Timestamp).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(al => al.User)
                .WithMany(u => u.AuditLogs)
                .HasForeignKey(al => al.UserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // StockMovement configuration
        modelBuilder.Entity<StockMovement>(entity =>
        {
            entity.HasIndex(e => e.CreatedAt);
            entity.HasIndex(e => new { e.ProductId, e.CreatedAt });
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(sm => sm.Product)
                .WithMany(p => p.StockMovements)
                .HasForeignKey(sm => sm.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(sm => sm.User)
                .WithMany()
                .HasForeignKey(sm => sm.UserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // StockAlert configuration
        modelBuilder.Entity<StockAlert>(entity =>
        {
            entity.HasIndex(e => e.CreatedAt);
            entity.HasIndex(e => new { e.UserId, e.IsRead, e.IsDismissed });
            entity.HasIndex(e => new { e.UserId, e.ProductId, e.AlertType });
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(sa => sa.User)
                .WithMany()
                .HasForeignKey(sa => sa.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(sa => sa.Product)
                .WithMany()
                .HasForeignKey(sa => sa.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // UserRecentProduct configuration
        modelBuilder.Entity<UserRecentProduct>(entity =>
        {
            entity.HasIndex(e => new { e.UserId, e.ProductId }).IsUnique();
            entity.HasIndex(e => new { e.UserId, e.AccessedAt });
            entity.Property(e => e.AccessedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(urp => urp.User)
                .WithMany(u => u.RecentProducts)
                .HasForeignKey(urp => urp.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(urp => urp.Product)
                .WithMany()
                .HasForeignKey(urp => urp.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // TelegramConversationState configuration
        modelBuilder.Entity<TelegramConversationState>(entity =>
        {
            entity.HasIndex(e => e.ChatId).IsUnique();
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(tcs => tcs.User)
                .WithMany()
                .HasForeignKey(tcs => tcs.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ProcessedOrder configuration
        modelBuilder.Entity<ProcessedOrder>(entity =>
        {
            // Unique constraint: one order per platform can only be processed once per product
            entity.HasIndex(e => new { e.PlatformConnectionId, e.PlatformOrderId, e.ProductId }).IsUnique();
            entity.HasIndex(e => new { e.UserId, e.ProcessedAt });
            entity.HasIndex(e => e.OrderStatus);
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.UpdatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.ProcessedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasOne(po => po.User)
                .WithMany()
                .HasForeignKey(po => po.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(po => po.Product)
                .WithMany()
                .HasForeignKey(po => po.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(po => po.PlatformConnection)
                .WithMany()
                .HasForeignKey(po => po.PlatformConnectionId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
