using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Microsoft.Extensions.Http;
using Microsoft.AspNetCore.RateLimiting;
using System.Text;
using System.Threading.RateLimiting;
using StokSync.Infrastructure.Data;
using StokSync.Infrastructure.Services;
using StokSync.Infrastructure.Jobs;
using StokSync.Core.Interfaces;
using StokSync.Core.Configuration;
using StokSync.Core.Settings;
using Hangfire;
using Hangfire.PostgreSql;
using Resend;

var builder = WebApplication.CreateBuilder(args);

// Add DbContext with PostgreSQL
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Add JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secretKey = jwtSettings["SecretKey"]!;

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
    };
});

builder.Services.AddAuthorization();

// Register HttpClient for API calls
builder.Services.AddHttpClient();

// Configure default HttpClient with automatic decompression
builder.Services.ConfigureAll<HttpClientFactoryOptions>(options =>
{
    options.HttpMessageHandlerBuilderActions.Add(builder =>
    {
        builder.PrimaryHandler = new HttpClientHandler
        {
            AutomaticDecompression = System.Net.DecompressionMethods.GZip | System.Net.DecompressionMethods.Deflate
        };
    });
});

// Register configuration settings
builder.Services.Configure<ExternalAPISettings>(builder.Configuration.GetSection("ExternalAPIs"));
builder.Services.Configure<BackgroundJobSettings>(builder.Configuration.GetSection("BackgroundJobs"));
builder.Services.Configure<IyzicoSettings>(builder.Configuration.GetSection("Iyzico"));
builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection("Email"));

// Register services
builder.Services.AddDataProtection(); // For encrypting platform credentials
builder.Services.AddSingleton<IEncryptionService, EncryptionService>(); // AES-256 encryption for API credentials
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IPlatformService, PlatformService>();
builder.Services.AddScoped<ITrendyolService, TrendyolService>();
builder.Services.AddScoped<IHepsiburadaService, HepsiburadaService>();
builder.Services.AddScoped<IOrderService, OrderService>();
// Telegram Bot Services
builder.Services.AddSingleton<ITelegramCommandParser, TelegramCommandParser>();
builder.Services.AddScoped<ITelegramBotService, TelegramBotService>();
builder.Services.AddHostedService<TelegramPollingService>(); // Background polling for local dev
builder.Services.AddScoped<IAlertService, AlertService>();
builder.Services.AddScoped<IPaymentService, IyzicoService>();
builder.Services.AddScoped<StokSync.API.Services.ITrendyolApiService, StokSync.API.Services.TrendyolApiService>();
builder.Services.AddScoped<IOrderProcessingService, OrderProcessingService>();
builder.Services.AddScoped<IProductMatchingService, ProductMatchingService>();

// Email service with Resend
builder.Services.AddOptions<ResendClientOptions>()
    .Configure<Microsoft.Extensions.Options.IOptions<EmailSettings>>((resendOptions, emailSettings) =>
    {
        resendOptions.ApiToken = emailSettings.Value.ResendApiKey;
    });
builder.Services.AddHttpClient<IResend, ResendClient>();
builder.Services.AddScoped<IEmailService, EmailService>();

// Add Rate Limiting for security
builder.Services.AddRateLimiter(options =>
{
    // Global rate limit
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                AutoReplenishment = true,
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1)
            }));

    // Strict rate limit for authentication endpoints (prevent brute force)
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                AutoReplenishment = true,
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(15)
            }));
});

// Add Hangfire with PostgreSQL Storage
builder.Services.AddHangfire(configuration => configuration
    .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
    .UseSimpleAssemblyNameTypeSerializer()
    .UseRecommendedSerializerSettings()
    .UsePostgreSqlStorage(options =>
        options.UseNpgsqlConnection(builder.Configuration.GetConnectionString("DefaultConnection"))));

builder.Services.AddHangfireServer();

// Add CORS with proper security
builder.Services.AddCors(options =>
{
    // Development policy - allow all origins
    options.AddPolicy("Development", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });

    // Production policy - restrict to specific origins
    options.AddPolicy("Production", policy =>
    {
        var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>()
            ?? new[] { "https://easystok.com.tr", "https://www.easystok.com.tr", "https://app.easystok.com.tr" };

        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Add Controllers
builder.Services.AddControllers();

// Add Swagger/OpenAPI with JWT support
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "EasyStok API",
        Version = "v1",
        Description = "Telegram-native Stock Management Platform API"
    });

    // Add JWT Authentication to Swagger
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter 'Bearer' [space] and then your JWT token.\n\nExample: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            new string[] {}
        }
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Use appropriate CORS policy based on environment
if (app.Environment.IsDevelopment())
{
    app.UseCors("Development");
}
else
{
    app.UseCors("Production");
}

// Add rate limiting middleware
app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

// Hangfire Dashboard
app.UseHangfireDashboard("/hangfire");

// Configure Hangfire recurring jobs from configuration
var backgroundJobSettings = app.Services.GetRequiredService<Microsoft.Extensions.Options.IOptions<BackgroundJobSettings>>().Value;

// Stock sync is disabled - stock updates happen when orders come in or user manually changes stock
if (!string.IsNullOrEmpty(backgroundJobSettings.StockSyncCron))
{
    RecurringJob.AddOrUpdate<StockSyncJob>(
        "stock-sync-job",
        job => job.ExecuteAsync(),
        backgroundJobSettings.StockSyncCron);
}
else
{
    // Remove the job if it was previously scheduled
    RecurringJob.RemoveIfExists("stock-sync-job");
}

RecurringJob.AddOrUpdate<OrderSyncJob>(
    "order-sync-job",
    job => job.ExecuteAsync(),
    backgroundJobSettings.OrderSyncCron);

RecurringJob.AddOrUpdate<AlertCheckJob>(
    "alert-check-job",
    job => job.ExecuteAsync(),
    "0 * * * *"); // Every hour

app.MapControllers();

app.Run();
