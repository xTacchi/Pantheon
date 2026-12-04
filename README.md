# PANTHEON

Portada de noticias y datos oficiales, con estética inspirada en NieR:Automata.

- **Noticias**: los últimos titulares de El País, El Mundo y Canal Red (esta, a través de Diario Red). Cada tarjeta enlaza al artículo original.
- **Datos**: indicadores del INE y de Eurostat (economía, vivienda y salarios). Cada cifra indica su serie y enlaza a la tabla oficial.
- **Fichas de medios**: propiedad, línea editorial y fuentes de cada medio.

Pantheon solo muestra titulares, un extracto corto y una miniatura, siempre con enlace al medio. Si algún medio prefiere que no aparezca, basta con quitarlo de `scripts/actualizar.mjs`.

## Cómo funciona

No hay servidor. Es una web estática (`docs/`) y dos scripts que la rellenan:

| Archivo | Qué hace |
|---|---|
| `scripts/actualizar.mjs` | Lee los RSS de los medios y genera `docs/noticias.json` y `docs/noticias.js`. |
| `scripts/datos.mjs` | Descarga series del INE y Eurostat y genera `docs/datos.json` y `docs/datos.js`. |
| `docs/medios.js` | Información de cada medio (a mano, con sus fuentes). |
| `docs/index.html` | La página. |
| `.github/workflows/publicar.yml` | Dos veces por hora (si GitHub no lo retrasa) y en cada cambio, ejecuta los scripts y publica en GitHub Pages. |

## Canal Red se descarga desde un PC

Diario Red usa Cloudflare y rechaza a los servidores de GitHub (responde con un desafío anti-bots), aunque deja pasar a un lector normal. Por eso:

- `node scripts/actualizar.mjs` en un PC descarga Canal Red y guarda sus noticias en `datos-locales/canalred.json`, que sí está en el repositorio.
- En GitHub, el script lee ese archivo en vez de descargarlo.
- `scripts/subir-canalred.ps1` hace todo el ciclo (descargar, commit y push si hay novedades).
- `scripts/programar-canalred.ps1` crea la tarea de Windows "Pantheon - Canal Red", que lo ejecuta oculta una vez a la semana, los lunes a las 10:00 (con `-Quitar` se elimina). Su registro queda en `registro/canalred.log`. Solo funciona con el PC encendido y con la sesión iniciada; si a esa hora no lo está, se ejecuta en cuanto se pueda.
- Si el archivo lleva más de 8 días sin actualizarse, la web avisa de que Canal Red está desactualizado.

## Probarlo en local

Hace falta Node 18 o superior.

```powershell
node scripts/actualizar.mjs
node scripts/datos.mjs
python -m http.server 8000 --directory docs
```

Después, abre http://localhost:8000

## Añadir cosas

- **Un medio**: una entrada más en `MEDIOS` de `scripts/actualizar.mjs` (comprueba antes que su RSS tenga noticias) y su ficha en `docs/medios.js`.
- **Un indicador**: una entrada más en `INDICADORES` de `scripts/datos.mjs`.

## Principio de los datos

Lo que aparece lleva su fuente. Si algo no se pudo comprobar, la propia web lo dice. Las orientaciones políticas son clasificaciones citadas de otras fuentes, no un juicio sobre ningún medio.
