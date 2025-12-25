# StokSync Security Keys Generator
# Run this script to generate secure encryption keys for your application

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "StokSync Security Keys Generator" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Generate AES-256 Key (32 bytes = 256 bits)
Write-Host "Generating AES-256 Encryption Key..." -ForegroundColor Yellow
$key = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$keyBase64 = [Convert]::ToBase64String($key)

# Generate IV (16 bytes = 128 bits)
Write-Host "Generating Initialization Vector (IV)..." -ForegroundColor Yellow
$iv = New-Object byte[] 16
$rng.GetBytes($iv)
$ivBase64 = [Convert]::ToBase64String($iv)

# Generate JWT Secret (64 bytes for extra security)
Write-Host "Generating JWT Secret Key..." -ForegroundColor Yellow
$jwtBytes = New-Object byte[] 64
$rng.GetBytes($jwtBytes)
$jwtSecret = [Convert]::ToBase64String($jwtBytes)

Write-Host ""
Write-Host "====================================" -ForegroundColor Green
Write-Host "Generated Keys (SAVE THESE SECURELY!)" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green
Write-Host ""

Write-Host "AES-256 Encryption Key:" -ForegroundColor Cyan
Write-Host $keyBase64 -ForegroundColor White
Write-Host ""

Write-Host "Initialization Vector (IV):" -ForegroundColor Cyan
Write-Host $ivBase64 -ForegroundColor White
Write-Host ""

Write-Host "JWT Secret Key:" -ForegroundColor Cyan
Write-Host $jwtSecret -ForegroundColor White
Write-Host ""

Write-Host "====================================" -ForegroundColor Yellow
Write-Host "Environment Variables for .env file:" -ForegroundColor Yellow
Write-Host "====================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "Encryption__Key=$keyBase64" -ForegroundColor White
Write-Host "Encryption__IV=$ivBase64" -ForegroundColor White
Write-Host "JwtSettings__SecretKey=$jwtSecret" -ForegroundColor White
Write-Host ""

# Ask if user wants to save to file
Write-Host ""
$response = Read-Host "Do you want to save these keys to a .env.example file? (y/n)"

if ($response -eq 'y' -or $response -eq 'Y') {
    $envContent = @"
# Database Connection
ConnectionStrings__DefaultConnection=Host=localhost;Database=StokSync;Username=stoksync_user;Password=YOUR_STRONG_PASSWORD

# JWT Settings
JwtSettings__SecretKey=$jwtSecret
JwtSettings__Issuer=StokSync.API
JwtSettings__Audience=StokSync.Client
JwtSettings__ExpirationMinutes=60

# Encryption Settings (AES-256)
Encryption__Key=$keyBase64
Encryption__IV=$ivBase64

# CORS Allowed Origins (Development)
AllowedOrigins__0=http://localhost:5173
AllowedOrigins__1=http://localhost:3000

# CORS Allowed Origins (Production - Update these with your actual domains)
# AllowedOrigins__0=https://stoksync.com.tr
# AllowedOrigins__1=https://www.stoksync.com.tr
# AllowedOrigins__2=https://app.stoksync.com.tr
"@

    $envPath = Join-Path $PSScriptRoot "StokSync.API\.env.example"
    $envContent | Out-File -FilePath $envPath -Encoding UTF8

    Write-Host ""
    Write-Host "Keys saved to: $envPath" -ForegroundColor Green
    Write-Host ""
    Write-Host "IMPORTANT:" -ForegroundColor Red
    Write-Host "1. Copy .env.example to .env in the StokSync.API directory" -ForegroundColor Yellow
    Write-Host "2. Update the database password in .env" -ForegroundColor Yellow
    Write-Host "3. NEVER commit .env file to Git!" -ForegroundColor Red
    Write-Host "4. Make sure .env is in your .gitignore file" -ForegroundColor Yellow
} else {
    Write-Host ""
    Write-Host "Please copy the keys above and add them to your .env file manually." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Security Reminders:" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "1. Store these keys in a secure password manager" -ForegroundColor White
Write-Host "2. NEVER commit keys to version control" -ForegroundColor White
Write-Host "3. Use different keys for development and production" -ForegroundColor White
Write-Host "4. Rotate keys periodically for production" -ForegroundColor White
Write-Host "5. If keys are compromised, regenerate immediately" -ForegroundColor White
Write-Host ""
