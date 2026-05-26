# ====================================================================
# FILMORACPP - SERVIDOR LOCAL OFFLINE (run_server.ps1)
# ====================================================================
# Este script inicia un servidor web ligero nativo de Windows (PowerShell)
# en el puerto 8080 para evitar las restricciones CORS del navegador al
# cargar archivos modulares locales (ES6 modules).
#
# Para ejecutar: Clic derecho -> Ejecutar con PowerShell.
# ====================================================================

$port = 8080
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")

try {
    $listener.Start()
    Clear-Host
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host "           FILMORACPP - SERVIDOR LOCAL ACTIVO             " -ForegroundColor Cyan -Bold
    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host " Servidor web activo en: http://localhost:$port/" -ForegroundColor Green
    Write-Host " Presiona Ctrl+C en esta consola para detener el servidor." -ForegroundColor Yellow
    Write-Host "==========================================================" -ForegroundColor Cyan
    
    # Abre el navegador predeterminado automáticamente
    Start-Process "http://localhost:$port/"
    
    # Bucle para despachar peticiones de archivos del editor
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $req = $context.Request
        $res = $context.Response
        
        # Mapea la ruta URL al archivo físico local
        $urlPath = $req.Url.LocalPath
        if ($urlPath -eq "/") { $urlPath = "/index.html" }
        
        # Elimina caracteres extraños de la ruta y ensambla ruta física
        $urlPathClean = $urlPath.Replace("/", "\")
        if ($urlPathClean.StartsWith("\")) { $urlPathClean = $urlPathClean.Substring(1) }
        
        $localFile = Join-Path $PSScriptRoot $urlPathClean
        
        if (Test-Path $localFile -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($localFile)
            
            # Asigna el Content-Type correcto según la extensión (Crítico para ES6 Modules)
            $ext = [System.IO.Path]::GetExtension($localFile).ToLower()
            switch ($ext) {
                ".html" { $res.ContentType = "text/html; charset=utf-8" }
                ".css"  { $res.ContentType = "text/css" }
                ".js"   { $res.ContentType = "application/javascript" }
                ".json" { $res.ContentType = "application/json" }
                ".png"  { $res.ContentType = "image/png" }
                ".jpg"  { $res.ContentType = "image/jpeg" }
                default { $res.ContentType = "application/octet-stream" }
            }
            
            $res.ContentLength64 = $bytes.Length
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            # File Not Found
            $res.StatusCode = 404
            $errorBytes = [System.Text.Encoding]::UTF8.GetBytes("Error 404: Archivo no encontrado por FilmoraCPP Server")
            $res.OutputStream.Write($errorBytes, 0, $errorBytes.Length)
        }
        $res.Close()
    }
}
catch {
    Write-Host "Error al iniciar el servidor en el puerto $port : $_" -ForegroundColor Red
    Write-Host "Asegúrate de que no haya otro programa usando el puerto $port." -ForegroundColor Yellow
    Pause
}
finally {
    $listener.Stop()
}
