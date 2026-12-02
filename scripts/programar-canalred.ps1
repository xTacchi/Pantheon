# Programa en Windows la descarga de Canal Red desde este PC, cada 30 minutos.
#   Crear / actualizar la tarea:  powershell -ExecutionPolicy Bypass -File scripts\programar-canalred.ps1
#   Quitarla:                     powershell -ExecutionPolicy Bypass -File scripts\programar-canalred.ps1 -Quitar
# La tarea se ejecuta oculta, solo con tu sesión iniciada y con internet. El registro queda en
#   registro\canalred.log (dentro del proyecto; no se sube a git)

param([switch]$Quitar)

$nombre = 'Pantheon - Canal Red'

if ($Quitar) {
    Unregister-ScheduledTask -TaskName $nombre -Confirm:$false -ErrorAction SilentlyContinue
    Write-Output "Tarea '$nombre' eliminada."
    exit 0
}

$script  = Join-Path $PSScriptRoot 'subir-canalred.ps1'
$carpeta = Join-Path (Split-Path -Parent $PSScriptRoot) 'registro'
$registro = Join-Path $carpeta 'canalred.log'
New-Item -ItemType Directory -Force -Path $carpeta | Out-Null

# -WindowStyle Hidden oculta la consola (puede verse un destello muy breve al arrancar).
$orden = "& '$script' *>> '$registro'"
$accion = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -Command `"$orden`""

# Al iniciar sesión y, a partir de ahí, cada 30 minutos.
$alIniciar = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$cadaMedia = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 30) -RepetitionDuration (New-TimeSpan -Days 3650)

$ajustes = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -RunOnlyIfNetworkAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)

$usuario = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $nombre -Action $accion -Trigger @($alIniciar, $cadaMedia) `
    -Settings $ajustes -Principal $usuario -Force `
    -Description 'Descarga las noticias de Canal Red desde este PC y las sube al repositorio de Pantheon (Diario Red bloquea a los servidores de GitHub).' | Out-Null

Write-Output "Tarea '$nombre' creada: cada 30 minutos y al iniciar sesión."
Write-Output "Registro: $registro"
