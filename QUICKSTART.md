# StokSync Quick Start Guide

This guide will help you get StokSync up and running with all security features enabled.

## Prerequisites

- .NET 8.0 SDK
- Node.js 18+ and npm
- PostgreSQL 14+
- PowerShell (for generating encryption keys)

## Step 1: Generate Security Keys

Run the PowerShell script to generate encryption keys:

```powershell
cd StockSync
.\generate-keys.ps1
```

When prompted, type `y` to save the keys to `.env.example` file.

## Step 2: Configure Environment Variables

1. Navigate to the `StokSync.API` directory
2. Copy the generated `.env.example` to `.env`:
   ```powershell
   cd StokSync.API
   copy .env.example .env
   ```
3. Edit `.env` and update the database password:
   ```
   ConnectionStrings__DefaultConnection=Host=localhost;Database=StokSync;Username=stoksync_user;Password=YOUR_STRONG_PASSWORD
   ```

## Step 3: Set Up PostgreSQL Database

1. Create a PostgreSQL user and database:
   ```sql
   CREATE USER stoksync_user WITH PASSWORD 'your_strong_password';
   CREATE DATABASE StokSync OWNER stoksync_user;
   ```

2. Grant permissions:
   ```sql
   GRANT CONNECT ON DATABASE StokSync TO stoksync_user;
   GRANT USAGE ON SCHEMA public TO stoksync_user;
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO stoksync_user;
   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO stoksync_user;
   ```

## Step 4: Run Database Migrations

Apply the database migrations (this will create all tables including the new KVKK compliance fields):

```bash
cd StokSync.API
dotnet ef database update
```

## Step 5: Start the Backend

```bash
cd StokSync.API
dotnet run
```

The API will start on `https://localhost:5001` (HTTPS) and `http://localhost:5000` (HTTP).

## Step 6: Start the Frontend

In a new terminal:

```bash
cd stoksync-frontend
npm install
npm run dev
```

The frontend will start on `http://localhost:5173`.

## What's New - Security & KVKK Compliance

### 1. AES-256 Encryption
All API credentials (Trendyol, Hepsiburada, etc.) are now encrypted using AES-256 before being stored in the database.

### 2. KVKK Compliance
- User registration now requires KVKK consent
- All consent is tracked with timestamps and IP addresses
- KVKK privacy notice page is available at `/kvkk`

### 3. Rate Limiting
- Global: 100 requests per minute per IP
- Authentication: 5 attempts per 15 minutes per IP

### 4. Audit Logging
All sensitive operations are logged in the `AuditLogs` table:
- User login/logout
- Platform connections
- API credential access
- Profile changes

### 5. CORS Security
- Development: Permissive (localhost only)
- Production: Restricted to configured domains only

## Testing the New Features

### Test KVKK Consent
1. Navigate to `http://localhost:5173/register`
2. Fill in the registration form
3. Notice the required consent checkboxes
4. Click on "KVKK Aydınlatma Metni" to view the privacy notice
5. Complete registration

### Test Rate Limiting
Try making more than 5 login attempts within 15 minutes - you should be rate limited.

### Test Encryption
1. Register a user
2. Add a platform connection (future feature)
3. Check the database - API credentials should be encrypted

## Security Checklist

- [x] AES-256 encryption for API credentials
- [x] KVKK consent tracking
- [x] Rate limiting configured
- [x] Audit logging enabled
- [x] CORS properly configured
- [x] Environment variables secured
- [x] .gitignore configured to prevent credential leaks
- [ ] Apply migrations to production database
- [ ] Configure production CORS domains
- [ ] Set up SSL certificate for production
- [ ] Configure database backups
- [ ] Set up monitoring and alerts

## Important Security Notes

1. **NEVER commit the `.env` file to Git!** It's already in `.gitignore`.
2. **Use different encryption keys for production!** Run `generate-keys.ps1` again for production.
3. **Rotate keys periodically** - especially in production environments.
4. **Store production keys securely** - use a password manager or secrets management service.

## Troubleshooting

### Migration Errors
If you get migration errors, ensure PostgreSQL is running and credentials in `.env` are correct.

### Build Errors
If you get file locking errors, stop all running `dotnet run` processes:
```powershell
powershell -Command "Stop-Process -Name 'StokSync.API' -Force"
```

### Frontend Connection Issues
Ensure the backend is running and CORS is properly configured in `Program.cs`.

## Next Steps

1. Read [SECURITY_SETUP.md](SECURITY_SETUP.md) for detailed security configuration
2. Review the production deployment checklist
3. Configure additional security headers for production
4. Set up monitoring and logging services

## Support

For issues or questions:
- Check [SECURITY_SETUP.md](SECURITY_SETUP.md) for detailed documentation
- Review the KVKK compliance section
- Ensure all environment variables are properly set
