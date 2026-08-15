# Diagnostic script for WhatsApp Web JS Adapter issues on Windows
# Checks Node version, Chromium/Puppeteer, environment variables, session data

Write-Host "=== WhatsApp Web JS Diagnostic Tool ===" -ForegroundColor Cyan
Write-Host ""

# 1. Check Node.js version
Write-Host "1. Checking Node.js version..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "   Node version: $nodeVersion" -ForegroundColor Green
    # Recommend Node 16-18
    if ($nodeVersion -match '^v(\d+)\.') {
        $major = [int]$matches[1]
        if ($major -ge 16 -and $major -le 18) {
            Write-Host "   � ✓ Version is in recommended range (16-18)" -ForegroundColor Green
        } else {
            Write-Host "   �� ⚠ Version $major is outside recommended range 16-18" -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "   � ✗ Node.js not found or not in PATH" -ForegroundColor Red
    Write-Host "   Please install Node.js from https://nodejs.org" -ForegroundColor Red
}
Write-Host ""

# 2. Check for .env file and WhatsApp variables
Write-Host "2. Checking environment variables..." -ForegroundColor Yellow
$envFile = Join-Path -Path (Get-Location) -ChildPath '.env'
if (Test-Path $envFile) {
    Write-Host "   Found .env file at $envFile" -ForegroundColor Green
    # Show relevant variables (masking values if needed)
    $whatsAppVars = Get-Content $envFile | Where-Object { $_ -match '^WWEBJS_(WEB_VERSION|AUTH_TIMEOUT_MS|PROXY)' }
    if ($whatsAppVars) {
        Write-Host "   WhatsApp-related variables found:" -ForegroundColor Green
        foreach ($line in $whatsAppVars) {
            if ($line -match '^(.*?)=(.*)$') {
                $key = $matches[1]
                $value = $matches[2]
                # Mask proxy URL credentials if present
                if ($key -eq 'WWEBJS_PROXY_URL' -and $value -match '://[^:@]+:[^@]+@') {
                    $value = $value -replace '://[^:@]+:[^@]+@', '://****:****@'
                }
                Write-Host "      $key=$value" -ForegroundColor Green
            }
        }
    } else {
        Write-Host "   No WhatsApp-specific variables found in .env" -ForegroundColor Yellow
    }
} else {
    Write-Host "   No .env file found in project root" -ForegroundColor Yellow
    Write-Host "   Consider creating one with WWEBJS_WEB_VERSION and WWEBJS_AUTH_TIMEOUT_MS" -ForegroundColor Yellow
}
Write-Host ""

# 3. Test Chromium/Puppeteer launch
Write-Host "3. Testing Chromium/Puppeteer launch..." -ForegroundColor Yellow
$testScript = @"
const puppeteer = require('puppeteer');
(async () => {
  try {
    console.log('LAUNCH_START');
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox'],
      timeout: 30000
    });
    console.log('LAUNCH_SUCCESS');
    const page = await browser.newPage();
    console.log('PAGE_CREATED');
    await browser.close();
    console.log('TEST_END');
  } catch (error) {
    console.log('LAUNCH_ERROR:' + error.message);
    process.exit(1);
  }
})();
"@
$testFile = Join-Path -Path (Get-Location) -ChildPath 'test-chromium-diag.js'
Set-Content -Path $testFile -Value $testScript -Encoding UTF8

try {
    & node $testFile 2>&1 | ForEach-Object {
        if ($_ -match '^LAUNCH_ERROR:(.*)$') {
            Write-Host "   � ✗ Chromium launch failed:" -ForegroundColor Red
            Write-Host "     $($matches[1])" -ForegroundColor Red
            $global:chromiumOk = $false
        } elseif ($_ -eq 'LAUNCH_START') {
            Write-Host "   Launching Chromium (this may take a moment)..." -ForegroundColor Yellow
        } elseif ($_ -eq 'LAUNCH_SUCCESS') {
            Write-Host "   � ✓ Chromium launched successfully" -ForegroundColor Green
            $global:chromiumOk = $true
        } elseif ($_ -eq 'PAGE_CREATED') {
            Write-Host "   � ✓ Browser page created successfully" -ForegroundColor Green
        } elseif ($_ -eq 'TEST_END') {
            # Do nothing, just wait for completion
        } else {
            Write-Host "   [puppeteer] $_" -ForegroundColor DarkGray
        }
    }
} finally {
    Remove-Item $testFile -ErrorAction SilentlyContinue
}

if (-not $global:chromiumOk) {
    Write-Host ""
    Write-Host "   Troubleshooting tips:" -ForegroundColor Yellow
    Write-Host "   1. Try: npm rebuild puppeteer" -ForegroundColor Yellow
    Write-Host "   2. Install Chrome manually and set WWEBJS_EXECUTABLE_PATH in .env" -ForegroundColor Yellow
    Write-Host "   3. Check Windows Defender/AV quarantine for Chromium" -ForegroundColor Yellow
    Write-Host "   4. Run your terminal as Administrator" -ForegroundColor Yellow
}
Write-Host ""

# 4. Check session directories
Write-Host "4. Checking session data directories..." -ForegroundColor Yellow
$sessionPaths = @(
    Join-Path (Get-Location) '.sessions'
    Join-Path (Get-Location) 'sessions'
    # Add common config paths if known
)
$foundSessions = $false
foreach ($path in $sessionPaths) {
    if (Test-Path $path) {
        $foundSessions = $true
        $dirInfo = Get-ChildItem $path
        $count = ($dirInfo | Measure-Object).Count
        Write-Host "   Found session directory: $path ($count items)" -ForegroundColor Green
        if ($count -gt 0) {
            Write-Host "   �� ⚠ Session data exists - consider clearing if having issues" -ForegroundColor Yellow
            # Show newest few
            if ($count -le 5) {
                $dirInfo | ForEach-Object { Write-Host "      - $($_.Name)" -ForegroundColor DarkGray }
            } else {
                $dirInfo | Sort-Object LastWriteTime -Descending | Select-Object -First 3 | ForEach-Object { Write-Host "      - $($_.Name)" -ForegroundColor DarkGray }
                Write-Host "      ... and more" -ForegroundColor DarkGray
            }
        }
    }
}
if (-not $foundSessions) {
    Write-Host "   No session directories found (clean state)" -ForegroundColor Green
}
Write-Host ""

# 5. Check for common adapter config issues
Write-Host "5. Checking for common configuration issues..." -ForegroundColor Yellow
$configIssues = @()

# Check if package.json exists and has whatsapp-web.js
$packagePath = Join-Path (Get-Location) 'package.json'
if (Test-Path $packagePath) {
    try {
        $package = Get-Content $packagePath -Raw | ConvertFrom-Json
        if ($package.dependencies.'whatsapp-web.js') {
            Write-Host "   � ✓ whatsapp-web.js found in dependencies" -ForegroundColor Green
        } elseif ($package.devDependencies.'whatsapp-web.js') {
            Write-Host "   � ✓ whatsapp-web.js found in devDependencies" -ForegroundColor Green
        } else {
            Write-Host "   �� ⚠ whatsapp-web.js not found in package.json dependencies" -ForegroundColor Yellow
            $configIssues += "whatsapp-web.js missing from package.json"
        }
    } catch {
        Write-Host "   �� ⚠ Could not parse package.json" -ForegroundColor Yellow
        $configIssues += "Invalid package.json"
    }
} else {
    Write-Host "   �� ⚠ No package.json found" -ForegroundColor Yellow
    $configIssues += "Missing package.json"
}

if ($configIssues.Count -gt 0) {
    Write-Host "   Issues found:" -ForegroundColor Red
    foreach ($issue in $configIssues) {
        Write-Host "   - $issue" -ForegroundColor Red
    }
} else {
    Write-Host "   No obvious configuration issues detected" -ForegroundColor Green
}
Write-Host ""

# 6. Summary and recommendations
Write-Host "=== SUMMARY ===" -ForegroundColor Cyan
$issues = @()
if (-not $nodeVersion) { $issues += "Node.js not installed/PATH issue" }
if (-not (Test-Path $envFile)) { $issues += "Missing .env file with WWEBJS_* variables" }
if ($global:chromiumOk -eq $false) { $issues += "Chromium/Puppeteer launch failure" }

if ($issues.Count -eq 0) {
    Write-Host "��✓ No critical issues detected" -ForegroundColor Green
    Write-Host ""
    Write-Host "If you're still seeing QR/code failures:" -ForegroundColor Yellow
    Write-Host "1. Clear session data: rm -rf .\sessions\* sessions\*" -ForegroundColor Yellow
    Write-Host "2. Ensure you restarted terminal after creating .env" -ForegroundColor Yellow
    Write-Host "3. Try running as Administrator" -ForegroundColor Yellow
    Write-Host "4. Check application logs for specific error messages" -ForegroundColor Yellow
} else {
    Write-Host "��✗ Issues detected that may cause WhatsApp session failures:" -ForegroundColor Red
    foreach ($issue in $issues) {
        Write-Host "   - $issue" -ForegroundColor Red
    }
    Write-Host ""
    Write-Host "RECOMMENDED FIXES:" -ForegroundColor Yellow
    Write-Host "1. Fix Chromium issues first (see step 3 output above)" -ForegroundColor Yellow
    Write-Host "2. Create .env file with:" -ForegroundColor Yellow
    Write-Host "   WWEBJS_WEB_VERSION=2.2412.5" -ForegroundColor Yellow
    Write-Host "   WWEBJS_AUTH_TIMEOUT_MS=120000" -ForegroundColor Yellow
    Write-Host "3. Clear all session data:" -ForegroundColor Yellow
    Write-Host "   rm -rf .\sessions\* sessions\*" -ForegroundColor Yellow
    Write-Host "4. Restart your terminal/IDE completely" -ForegroundColor Yellow
    Write-Host "5. Run your application again" -ForegroundColor Yellow
}
Write-Host ""
Write-Host "=== OPTIONAL: Pairing Code Alternative ===" -ForegroundColor Cyan
Write-Host "If QR continues to fail, consider using pairing codes instead:" -ForegroundColor Yellow
Write-Host "1. Initialize WhatsApp adapter normally (wait for 'ready' event)" -ForegroundColor Yellow
Write-Host "2. Then call: await adapter.requestPairingCode('YOUR_PHONE_NUMBER');" -ForegroundColor Yellow
Write-Host "3. Display the returned code to user" -ForegroundColor Yellow
Write-Host "4. User enters code in WhatsApp: Settings → Linked Devices → Link a Device → 'Link with phone number'" -ForegroundColor Yellow
Write-Host ""

# Cleanup
Remove-Item $testFile -ErrorAction SilentlyContinue