# 启动晓波资讯站服务器
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "晓波智能资讯站启动脚本" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 切换到脚本所在目录
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptPath

Write-Host "当前目录: $PWD" -ForegroundColor Green
Write-Host ""

# 启动服务器
Write-Host "启动服务器..." -ForegroundColor Yellow
Write-Host ""
$pythonPath = "D:\ProgramData\miniconda3\envs\dcquant\python.exe"
& $pythonPath dynamic_server.py
