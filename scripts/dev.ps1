param(
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet('api', 'web')]
    [string]$Service
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$apiUrl = 'http://127.0.0.1:8000'

if ($Service -eq 'api') {
    Push-Location $projectRoot
    try {
        New-Item -ItemType Directory -Path .local -Force | Out-Null
        $env:ENVIRONMENT = 'development'
        $env:DATABASE_URL = 'sqlite:///./.local/synapse-dev.db'
        $env:JOB_DISPATCH = 'inline'
        $env:REDIS_URL = ''
        $env:CELERY_BROKER_URL = ''
        $env:GROQ_API_KEY = ''
        $env:FIREBASE_PROJECT_ID = $env:FIREBASE_PROJECT_ID ?? 'synapse-8ebfb'
        $env:FRONTEND_URL = 'http://localhost:3000'
        $env:JWT_SECRET = 'synapse-local-dev-only-change-before-deploying'
        python -m uvicorn synapse_api.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir synapse_api --reload-dir core
        exit $LASTEXITCODE
    } finally {
        Pop-Location
    }
}

Push-Location $projectRoot
try {
    $env:INTERNAL_API_URL = $apiUrl
    $env:NEXT_PUBLIC_API_URL = $apiUrl
    $env:NEXT_PUBLIC_WS_URL = 'ws://localhost:8000'
    npm.cmd run dev -- --hostname 127.0.0.1
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
