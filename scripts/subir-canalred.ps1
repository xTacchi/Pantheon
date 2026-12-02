# Descarga las noticias de Canal Red desde ESTE ordenador y las sube a GitHub si hay novedades.
# Motivo: Diario Red rechaza a los servidores de GitHub (Cloudflare), pero no a un lector normal.
# Uso:  powershell -ExecutionPolicy Bypass -File scripts\subir-canalred.ps1

$raiz = Split-Path -Parent $PSScriptRoot
Set-Location $raiz

function Paso($texto) { Write-Output "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $texto" }

Paso 'Descargando noticias...'
node scripts/actualizar.mjs
if ($LASTEXITCODE -ne 0) { Paso 'La descarga falló; no se sube nada.'; exit 1 }

$cambios = git status --porcelain datos-locales
if (-not $cambios) { Paso 'Sin novedades en Canal Red.'; exit 0 }

git add datos-locales
git commit -q -m 'Actualizar Canal Red (descarga desde el PC)'
if ($LASTEXITCODE -ne 0) { Paso 'No se pudo crear el commit.'; exit 1 }

git pull --rebase --autostash -q origin main
if ($LASTEXITCODE -ne 0) { Paso 'No se pudo sincronizar con GitHub; revisa el repositorio.'; exit 1 }

git push -q origin main
if ($LASTEXITCODE -ne 0) { Paso 'No se pudo subir a GitHub.'; exit 1 }

Paso 'Subido a GitHub: la web se actualizará en un par de minutos.'
