# Chay backend: tu tim JDK 21, tu tai Maven vao .tools/ neu chua co.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

# 1. JDK 21
$jdk = Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Directory -Filter "jdk-21*" -ErrorAction SilentlyContinue |
       Sort-Object Name -Descending | Select-Object -First 1
if ($jdk) {
    $env:JAVA_HOME = $jdk.FullName
} elseif (-not ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe"))) {
    Write-Host "Khong tim thay JDK 21. Hay cai: winget install EclipseAdoptium.Temurin.21.JDK --source winget" -ForegroundColor Red
    exit 1
}
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
Write-Host "JAVA_HOME = $env:JAVA_HOME" -ForegroundColor Cyan

# 2. Maven
$mvnVersion = '3.9.9'
$toolsDir = Join-Path $PSScriptRoot '.tools'
$mvnHome = Join-Path $toolsDir "apache-maven-$mvnVersion"
if (-not (Test-Path "$mvnHome\bin\mvn.cmd")) {
    Write-Host "Dang tai Maven $mvnVersion (chi lan dau)..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null
    $zip = Join-Path $toolsDir 'maven.zip'
    $url = "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/$mvnVersion/apache-maven-$mvnVersion-bin.zip"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    Expand-Archive -Path $zip -DestinationPath $toolsDir -Force
    Remove-Item $zip
}

# 3. Chay
& "$mvnHome\bin\mvn.cmd" spring-boot:run @args
