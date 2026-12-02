// Pantheon · recopilador de noticias
// Lee los feeds RSS de cada medio y escribe docs/noticias.json y docs/noticias.js
// Uso:  node scripts/actualizar.mjs      (Node 18+, sin dependencias)

import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = join(RAIZ, 'docs');

// Para añadir un medio: una línea más aquí.
// `propiedad` es la leyenda que se muestra junto a cada medio. Regla: solo se escribe lo que se puede
// comprobar en una fuente enlazada, y se dice cuando algo no consta. Revisar de vez en cuando
// (cambia `comprobado`): las compras y ventas de medios ocurren.
const COMPROBADO = '2026-12-02';

const MEDIOS = [
  {
    id: 'elpais', nombre: 'El País', feed: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada',
    propiedad: {
      grupo: 'Grupo PRISA',
      editora: 'PRISA Media, la división de medios del Grupo PRISA (que también tiene la Cadena SER).',
      control: 'PRISA cotiza en bolsa. Su mayor accionista es Amber Capital, del financiero Joseph Oughourlian, que además preside su consejo de administración (registro oficial de la CNMV y web de PRISA). Los porcentajes están más abajo.',
      nota: null,
      fuentes: [
        { etq: 'PRISA · información para inversores', url: 'https://www.prisa.com/inversores/informacion-general/' },
      ],
      comprobado: COMPROBADO,
    },
  },
  {
    id: 'elmundo', nombre: 'El Mundo', feed: 'https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml',
    propiedad: {
      grupo: 'RCS MediaGroup (Italia)',
      editora: 'Unidad Editorial, S.A. (así consta en el pie de su feed), que también edita Marca y Expansión.',
      control: 'Unidad Editorial pertenece al grupo italiano RCS MediaGroup, controlado por Urbano Cairo (Cairo Communication) desde que tomó el control de RCS en 2016.',
      nota: null,
      fuentes: [
        { etq: 'RCS MediaGroup · resultados del primer semestre de 2026', url: 'https://www.emarketstorage.it/sites/default/files/comunicati/2026-07/20260730_187501.pdf' },
        { etq: 'Wikipedia · Unidad Editorial', url: 'https://en.wikipedia.org/wiki/Unidad_Editorial' },
      ],
      comprobado: COMPROBADO,
    },
  },
  // El RSS de canalred.tv está vacío; sus noticias son de Diario Red (misma editora, según los avisos legales).
  {
    id: 'canalred', nombre: 'Canal Red', feed: 'https://www.diario-red.com/rss/',
    ua: 'Pantheon/1.0 (+https://github.com/xTacchi/Pantheon)',
    soloLocal: true, // Diario Red usa Cloudflare y rechaza a los servidores de GitHub
    propiedad: {
      grupo: 'Agitprop Comunicación y Análisis Político, S.L.',
      editora: 'Agitprop Comunicación y Análisis Político, S.L. (CIF B64299779, Madrid), según el aviso legal de canalred.tv.',
      control: 'Canal Red nació en 2023 impulsado por Pablo Iglesias. El aviso legal no indica quiénes son los socios de la sociedad; ese dato consta en el Registro Mercantil de Barcelona (hoja B-206.435).',
      nota: 'Las noticias de esta fuente se recogen de Diario Red, que tiene la misma editora. Se descargan desde el ordenador del autor de Pantheon, porque Diario Red rechaza a los servidores de GitHub.',
      fuentes: [
        { etq: 'Canal Red · aviso legal', url: 'https://www.canalred.tv/estaticas/aviso-legal.html' },
        { etq: 'Diario Red · aviso legal', url: 'https://www.diario-red.com/legal/' },
        { etq: 'Wikipedia · Canal Red', url: 'https://en.wikipedia.org/wiki/Canal_Red' },
      ],
      comprobado: COMPROBADO,
    },
  },
];

const POR_MEDIO = 12;      // noticias que se guardan de cada medio
const MAX_RESUMEN = 220;   // caracteres del extracto

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', laquo: '«', raquo: '»', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };

function decodificar(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTIDADES[n.toLowerCase()] ?? m);
}

function limpiarTexto(s = '') {
  const sinCdata = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // Se decodifica antes de quitar etiquetas por si el HTML llega escapado.
  return decodificar(decodificar(sinCdata).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function etiqueta(bloque, nombre) {
  const m = bloque.match(new RegExp(`<${nombre}(?:\\s[^>]*)?>([\\s\\S]*?)</${nombre}>`, 'i'));
  return m ? m[1] : '';
}

function atributo(tag, nombre) {
  const m = tag.match(new RegExp(`${nombre}="([^"]*)"`, 'i'));
  return m ? decodificar(m[1]) : '';
}

function cortar(s, max) {
  if (s.length <= max) return s;
  const corte = s.slice(0, max).replace(/\s+\S*$/, '');
  return corte.replace(/[.,;:\s]+$/, '') + '…';
}

function buscarImagen(bloque) {
  const candidatos = [];
  for (const m of bloque.matchAll(/<media:content\b[^>]*>/gi)) {
    const t = m[0];
    const url = atributo(t, 'url');
    const tipo = atributo(t, 'type');
    const medio = atributo(t, 'medium');
    if (url && (medio === 'image' || tipo.startsWith('image/') || /\.(jpe?g|png|webp)(\?|$)/i.test(url))) candidatos.push(url);
  }
  for (const m of bloque.matchAll(/<enclosure\b[^>]*>/gi)) {
    if (atributo(m[0], 'type').startsWith('image/')) candidatos.push(atributo(m[0], 'url'));
  }
  for (const m of bloque.matchAll(/<media:thumbnail\b[^>]*>/gi)) candidatos.push(atributo(m[0], 'url'));
  return candidatos.find((u) => u.startsWith('http')) ?? '';
}

function parsearFeed(xml, medio) {
  const items = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => m[1]);
  return items.map((it) => {
    const url = limpiarTexto(etiqueta(it, 'link')) || limpiarTexto(etiqueta(it, 'guid'));
    const titulo = limpiarTexto(etiqueta(it, 'title'));
    const resumen = cortar(limpiarTexto(etiqueta(it, 'description')).replace(/\s*Leer$/, ''), MAX_RESUMEN);
    const fecha = new Date(limpiarTexto(etiqueta(it, 'pubDate')));
    const seccion = limpiarTexto(etiqueta(it, 'category')) || '';
    const autor = limpiarTexto(etiqueta(it, 'dc:creator'));
    return {
      medio: medio.id,
      medioNombre: medio.nombre,
      titulo,
      resumen: resumen === titulo ? '' : resumen,
      imagen: buscarImagen(it),
      fecha: isNaN(fecha) ? null : fecha.toISOString(),
      seccion,
      autor,
      url,
    };
  }).filter((n) => n.titulo && /^https?:\/\//.test(n.url));
}

async function descargar(medio) {
  const r = await fetch(medio.feed, {
    headers: { 'User-Agent': medio.ua ?? 'Mozilla/5.0 (compatible; PantheonBot/1.0)', Accept: 'application/rss+xml, application/xml, text/xml' },
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return parsearFeed(await r.text(), medio).slice(0, POR_MEDIO);
}

// Medios con `soloLocal`: su web bloquea los servidores de GitHub (Cloudflare), así que se descargan
// desde un PC normal y las noticias se guardan en datos-locales/<id>.json, que sí se sube al repositorio.
// En GitHub el script lee ese archivo en vez de descargar. Si se queda viejo, la web lo avisa.
const EN_NUBE = process.env.GITHUB_ACTIONS === 'true';
const LOCALES = join(RAIZ, 'datos-locales');
const MAX_EDAD_LOCAL_H = 8 * 24;   // el PC descarga una vez a la semana; con un día de margen
const LATIDO_LOCAL_H = 3;     // aunque no haya novedades, se reescribe cada tanto para demostrar que sigue vivo

async function guardarLocal(medio, noticias) {
  const ruta = join(LOCALES, `${medio.id}.json`);
  let previo = null;
  try { previo = JSON.parse(await readFile(ruta, 'utf8')); } catch {}
  const igual = previo && JSON.stringify(previo.noticias) === JSON.stringify(noticias);
  const edadH = previo ? (Date.now() - new Date(previo.actualizado)) / 36e5 : Infinity;
  if (igual && edadH < LATIDO_LOCAL_H) return;
  await mkdir(LOCALES, { recursive: true });
  await writeFile(ruta, JSON.stringify({ medio: medio.id, actualizado: new Date().toISOString(), noticias }, null, 1));
  console.log(`  ↳ guardado datos-locales/${medio.id}.json`);
}

async function obtener(medio) {
  if (medio.soloLocal && EN_NUBE) {
    const d = JSON.parse(await readFile(join(LOCALES, `${medio.id}.json`), 'utf8'));
    return { noticias: d.noticias, local: { actualizado: d.actualizado } };
  }
  const noticias = await descargar(medio);
  if (medio.soloLocal && noticias.length > 0) await guardarLocal(medio, noticias);
  return { noticias };
}

// Si un medio falla, se conservan sus últimas noticias de la ejecución anterior.
let anteriores = [];
try { anteriores = JSON.parse(await readFile(join(SALIDA, 'noticias.json'), 'utf8')).noticias ?? []; } catch {}

const resultados = await Promise.allSettled(MEDIOS.map(obtener));
const noticias = [];
const estado = {};
resultados.forEach((r, i) => {
  const m = MEDIOS[i];
  if (r.status === 'fulfilled' && r.value.noticias.length > 0) {
    const lista = r.value.noticias;
    noticias.push(...lista);
    const edadH = r.value.local ? (Date.now() - new Date(r.value.local.actualizado)) / 36e5 : 0;
    if (r.value.local && edadH > MAX_EDAD_LOCAL_H) {
      estado[m.id] = { ok: false, error: `desactualizado: la última descarga desde el PC fue hace ${Math.round(edadH / 24)} días`, conservadas: lista.length, origen: 'local' };
      console.error(`✘ ${m.nombre}: datos locales de hace ${Math.round(edadH / 24)} días`);
    } else {
      estado[m.id] = { ok: true, total: lista.length, ...(r.value.local ? { origen: 'local', actualizado: r.value.local.actualizado } : {}) };
      console.log(`✔ ${m.nombre}: ${lista.length} noticias${r.value.local ? ' (datos locales)' : ''}`);
    }
  } else {
    const motivo = r.status === 'fulfilled' ? 'feed sin noticias' : String(r.reason?.message ?? r.reason);
    const previas = anteriores.filter((n) => n.medio === m.id);
    noticias.push(...previas);
    estado[m.id] = { ok: false, error: motivo, conservadas: previas.length };
    console.error(`✘ ${m.nombre}: ${motivo} (se conservan ${previas.length} anteriores)`);
  }
});

if (noticias.length === 0) {
  console.error('Ningún medio respondió; no se toca el archivo anterior.');
  process.exit(1);
}

noticias.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));

const datos = {
  actualizado: new Date().toISOString(),
  medios: MEDIOS.map(({ id, nombre, propiedad }) => ({ id, nombre, propiedad })),
  estado,
  noticias,
};

await mkdir(SALIDA, { recursive: true });
await writeFile(join(SALIDA, 'noticias.json'), JSON.stringify(datos, null, 1));
// La versión .js permite abrir index.html con doble clic, sin servidor.
await writeFile(join(SALIDA, 'noticias.js'), `window.PANTHEON = ${JSON.stringify(datos)};\n`);
console.log(`Guardadas ${noticias.length} noticias en docs/`);
