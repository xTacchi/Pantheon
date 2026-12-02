# Programa en Windows la descarga de Canal Red desde este PC, una vez a la semana (lunes, 10:00).
# Si a esa hora el PC está apagado o sin sesión, se ejecuta en cuanto se pueda.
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

# Una vez a la semana. -StartWhenAvailable (abajo) recupera la ejecución si se perdió.
$semanal = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At '10:00'

$ajustes = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -RunOnlyIfNetworkAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)

$usuario = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $nombre -Action $accion -Trigger $semanal `
    -Settings $ajustes -Principal $usuario -Force `
    -Description 'Descarga las noticias de Canal Red desde este PC y las sube al repositorio de Pantheon (Diario Red bloquea a los servidores de GitHub).' | Out-Null

Write-Output "Tarea '$nombre' creada: los lunes a las 10:00 (o en cuanto se pueda, si se pierde)."
Write-Output "Registro: $registro"
