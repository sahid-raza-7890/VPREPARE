$conn = Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue
if ($conn) {
    $portPid = $conn.OwningProcess | Select-Object -First 1
    if ($portPid -gt 0) {
        Stop-Process -Id $portPid -Force -ErrorAction SilentlyContinue
        Write-Host "Pre-cleaned port 8080"
    }
}
