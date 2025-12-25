# StokSync Security Setup Guide

## Table of Contents
1. [Environment Variables Setup](#environment-variables-setup)
2. [Generating Encryption Keys](#generating-encryption-keys)
3. [Database Security](#database-security)
4. [KVKK Compliance](#kvkk-compliance)
5. [Rate Limiting](#rate-limiting)
6. [Production Deployment Checklist](#production-deployment-checklist)

---

## Environment Variables Setup

### Step 1: Create .env file

Create a `.env` file in the `StokSync.API` directory. **NEVER commit this file to Git!**

```bash
# Database Connection
ConnectionStrings__DefaultConnection=Host=localhost;Database=StokSync;Username=stoksync_user;Password=YOUR_STRONG_PASSWORD

# JWT Settings
JwtSettings__SecretKey=YOUR_JWT_SECRET_KEY_HERE_MINIMUM_32_CHARACTERS
JwtSettings__Issuer=StokSync.API
JwtSettings__Audience=StokSync.Client
JwtSettings__ExpirationMinutes=60

# Encryption Settings (AES-256)
Encryption__Key=YOUR_BASE64_ENCRYPTION_KEY_HERE
Encryption__IV=YOUR_BASE64_IV_HERE

# CORS Allowed Origins (Production)
AllowedOrigins__0=https://stoksync.com.tr
AllowedOrigins__1=https://www.stoksync.com.tr
AllowedOrigins__2=https://app.stoksync.com.tr
```

### Step 2: Add to .gitignore

Make sure your `.gitignore` includes:

```
.env
*.env
appsettings.Production.json
*.pfx
*.key
```

---

## Generating Encryption Keys

### For AES-256 Encryption (API Credentials)

Run this PowerShell script to generate secure encryption keys:

```powershell
# Generate AES-256 Key (32 bytes = 256 bits)
$key = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$keyBase64 = [Convert]::ToBase64String($key)
Write-Host "Encryption Key: $keyBase64"

# Generate IV (16 bytes = 128 bits)
$iv = New-Object byte[] 16
$rng.GetBytes($iv)
$ivBase64 = [Convert]::ToBase64String($iv)
Write-Host "Encryption IV: $ivBase64"
```

**SAVE THESE VALUES!** You'll need them in your `.env` file:
- `Encryption__Key=<keyBase64>`
- `Encryption__IV=<ivBase64>`

### For JWT Secret Key

Generate a strong JWT secret:

```powershell
# Generate JWT Secret (minimum 32 characters)
$bytes = New-Object byte[] 64
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$secret = [Convert]::ToBase64String($bytes)
Write-Host "JWT Secret: $secret"
```

---

## Database Security

### 1. Create Limited Database User

```sql
-- PostgreSQL
CREATE USER stoksync_app WITH PASSWORD 'strong_password_here';

-- Grant only necessary permissions
GRANT CONNECT ON DATABASE StokSync TO stoksync_app;
GRANT USAGE ON SCHEMA public TO stoksync_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO stoksync_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO stoksync_app;

-- DO NOT grant DROP, CREATE, ALTER permissions to application user!
```

### 2. Enable SSL/TLS for Database Connection

Update connection string to use SSL:

```
Host=your-db-host;Database=StokSync;Username=stoksync_app;Password=xxx;SSL Mode=Require;Trust Server Certificate=false
```

### 3. Enable Database Encryption at Rest

- **AWS RDS**: Enable encryption when creating the database
- **Azure SQL**: Enable TDE (Transparent Data Encryption)
- **PostgreSQL**: Use pgcrypto extension

---

## KVKK Compliance

### Required Changes Made

1. **User Model**: Added consent tracking fields
   - `KvkkConsentAccepted`: Boolean
   - `KvkkConsentAcceptedAt`: DateTime
   - `KvkkConsentIpAddress`: String (IP of user who gave consent)
   - `TermsAccepted`: Boolean
   - `TermsAcceptedAt`: DateTime
   - `TermsAcceptedIpAddress`: String
   - `MarketingConsent`: Boolean (optional)
   - `MarketingConsentAt`: DateTime

2. **AuditLog Entity**: Tracks all sensitive operations
   - User login/logout
   - Platform connection/disconnection
   - API credential access
   - Profile changes
   - Password changes

### Migration Command

Run this to create the database migration:

```bash
cd StokSync.API
dotnet ef migrations add AddKVKKComplianceAndAuditLog --project ../StokSync.Infrastructure --startup-project .
dotnet ef database update
```

### KVKK Aydinlatma Metni (Privacy Notice)

You MUST create a privacy notice page. Template provided in `stoksync-frontend/src/pages/KVKK.tsx`

### Required on Registration

- Checkbox for KVKK consent (required)
- Checkbox for Terms of Service (required)
- Checkbox for marketing consent (optional)
- Store IP address and timestamp when user accepts

---

## Rate Limiting

### Configured Limits

1. **Global Rate Limit**
   - 100 requests per minute per IP address
   - Prevents API abuse

2. **Authentication Endpoints**
   - 5 attempts per 15 minutes per IP address
   - Prevents brute force attacks
   - Apply to: `/api/auth/login`, `/api/auth/register`

### Usage in Controllers

```csharp
[HttpPost("login")]
[EnableRateLimiting("auth")]  // Apply strict rate limiting
public async Task<IActionResult> Login(LoginRequest request)
{
    // ... login logic
}
```

---

## Production Deployment Checklist

### Before Launch

- [ ] Set `ASPNETCORE_ENVIRONMENT=Production`
- [ ] Generate and set encryption keys in environment variables
- [ ] Configure CORS with actual production domains
- [ ] Enable HTTPS only (no HTTP allowed)
- [ ] Set up database with limited user permissions
- [ ] Enable database encryption at rest
- [ ] Set up automated database backups
- [ ] Configure logging (Sentry, Application Insights, etc.)
- [ ] Set up monitoring and alerts
- [ ] Test rate limiting
- [ ] Create KVKK Aydınlatma Metni page
- [ ] Create Kullanım Koşulları (Terms) page
- [ ] Add consent checkboxes to registration
- [ ] Test password reset flow
- [ ] Enable 2FA (optional but recommended)
- [ ] Set up SSL certificate for API domain
- [ ] Configure firewall rules
- [ ] Set up DDoS protection (Cloudflare, AWS Shield, etc.)
- [ ] Penetration testing (recommended)
- [ ] KVKK compliance review

### Security Headers

Add these to production:

```csharp
app.Use(async (context, next) =>
{
    context.Response.Headers.Add("X-Content-Type-Options", "nosniff");
    context.Response.Headers.Add("X-Frame-Options", "DENY");
    context.Response.Headers.Add("X-XSS-Protection", "1; mode=block");
    context.Response.Headers.Add("Referrer-Policy", "strict-origin-when-cross-origin");
    context.Response.Headers.Add("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
    await next();
});
```

### Monitoring

Track these metrics:

- Failed login attempts (alert if > 10 per IP in 1 hour)
- API response times
- Database query performance
- Error rates
- Rate limit violations
- Unusual API usage patterns

---

## Security Incident Response Plan

### 1. Detection (Immediate)
- Monitor for unusual activity
- Alert on multiple failed logins
- Alert on bulk data access

### 2. Containment (Within 1 hour)
- Disable affected accounts
- Revoke API tokens
- Block suspicious IPs

### 3. Assessment (Within 24 hours)
- Determine scope of breach
- Identify affected users
- Document everything

### 4. Notification (Within 72 hours - KVKK requirement!)
- Notify KVKK Board (veri@kvkk.gov.tr)
- Notify affected users
- Public disclosure if necessary

### 5. Recovery
- Reset all credentials
- Patch vulnerability
- Restore from clean backup

### 6. Post-Incident
- Full investigation
- Update security measures
- Document lessons learned

---

## Contact for KVKK

If users want to exercise their KVKK rights:

- Email: kvkk@stoksync.com.tr (create this)
- Or via contact form on website

---

## Additional Resources

- [KVKK Official Website](https://www.kvkk.gov.tr/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [ASP.NET Core Security Best Practices](https://docs.microsoft.com/en-us/aspnet/core/security/)

