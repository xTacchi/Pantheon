// Pantheon · indicadores de institutos oficiales de estadística
// Descarga series del INE (API Tempus) y de Eurostat y escribe docs/datos.json y docs/datos.js
// Uso:  node scripts/datos.mjs      (Node 18+, sin dependencias)
//
// Regla de la casa: no se calcula ni se corrige nada. Se guarda el valor tal cual lo publica
// el instituto, con su código de serie y un enlace a la tabla oficial.

import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = join(RAIZ, 'docs');

const EUROSTAT = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';
const INE = 'https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/';
const ZONA_EURO = 'EA21'; // zona euro (21 países desde 2026). Si cambia, se actualiza aquí.

// Para añadir un indicador: una entrada más aquí.
const INDICADORES = [
  {
    id: 'ipc', titulo: 'Inflación', descripcion: 'Variación anual del IPC general · España',
    unidad: '%', gran: 'mes', fuente: 'INE', cod: 'IPC290750', puntos: 24,
    enlace: 'https://www.ine.es/consul/serie.do?s=IPC290750&nult=100',
  },
  {
    id: 'paro', titulo: 'Tasa de paro', descripcion: 'Encuesta de Población Activa (EPA) · España',
    unidad: '%', gran: 'trimestre', fuente: 'INE', cod: 'EPA452434', puntos: 20,
    enlace: 'https://www.ine.es/consul/serie.do?s=EPA452434&nult=100',
  },
  {
    id: 'poblacion', titulo: 'Población residente', descripcion: 'Estadística Continua de Población · España',
    unidad: 'personas', gran: 'trimestre', fuente: 'INE', cod: 'ECP320', puntos: 16,
    enlace: 'https://www.ine.es/consul/serie.do?s=ECP320&nult=100',
  },
  {
    id: 'pib', titulo: 'PIB', descripcion: 'Variación interanual del volumen, ajustado de estacionalidad',
    unidad: '%', gran: 'trimestre', fuente: 'Eurostat', dataset: 'namq_10_gdp', puntos: 16,
    filtros: { na_item: 'B1GQ', s_adj: 'SCA', unit: 'CLV_PCH_SM' },
    geo: 'ES', comparar: [{ nombre: 'Zona euro', geo: ZONA_EURO }],
    enlace: 'https://ec.europa.eu/eurostat/databrowser/view/namq_10_gdp/default/table?lang=es',
  },
  {
    id: 'paro-ue', titulo: 'Paro armonizado', descripcion: 'Porcentaje de la población activa, ajustado de estacionalidad · método Eurostat',
    unidad: '%', gran: 'mes', fuente: 'Eurostat', dataset: 'une_rt_m', puntos: 24,
    filtros: { s_adj: 'SA', age: 'TOTAL', unit: 'PC_ACT', sex: 'T' },
    geo: 'ES', comparar: [{ nombre: 'Zona euro', geo: ZONA_EURO }],
    enlace: 'https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table?lang=es',
  },

  // ---- Vivienda ----
  {
    id: 'vivienda', titulo: 'Precio de la vivienda', descripcion: 'Variación anual del Índice de Precios de Vivienda (IPV) · España',
    unidad: '%', gran: 'trimestre', fuente: 'INE', cod: 'IPV1376', puntos: 20,
    enlace: 'https://www.ine.es/consul/serie.do?s=IPV1376&nult=100',
  },
  {
    id: 'vivienda-ue', titulo: 'Vivienda: España y zona euro', descripcion: 'Variación anual del índice de precios de la vivienda · Eurostat',
    unidad: '%', gran: 'trimestre', fuente: 'Eurostat', dataset: 'prc_hpi_q', puntos: 20,
    filtros: { purchase: 'TOTAL', unit: 'RCH_A' },
    geo: 'ES', comparar: [{ nombre: 'Zona euro', geo: ZONA_EURO }],
    enlace: 'https://ec.europa.eu/eurostat/databrowser/view/prc_hpi_q/default/table?lang=es',
  },
  {
    id: 'alquiler', titulo: 'Precio del alquiler', descripcion: 'Variación anual del Índice de Precios de Vivienda en Alquiler · España · dato anual',
    unidad: '%', gran: 'anio', fuente: 'INE', cod: 'IPVA5016', puntos: 8,
    enlace: 'https://www.ine.es/consul/serie.do?s=IPVA5016&nult=100',
  },

  {
    id: 'alquiler-ref', titulo: 'Alquiler: índice de referencia', descripcion: 'Variación anual del Índice de Referencia de Arrendamientos de Vivienda (IRAV) · España · dato mensual',
    unidad: '%', gran: 'mes', fuente: 'INE', cod: 'IRAV1', puntos: 18,
    enlace: 'https://www.ine.es/consul/serie.do?s=IRAV1&nult=100',
  },
  {
    id: 'viviendas-vacias', titulo: 'Viviendas vacías', descripcion: 'Viviendas censadas como vacías · Censo de 2011, la última cifra que el INE ofrece por su API',
    unidad: 'viviendas', gran: 'anio', fuente: 'INE', cod: 'CENSO1527214', puntos: 2,
    contexto: [{ nombre: 'Total de viviendas censadas', cod: 'CENSO1527219', unidad: 'viviendas' }],
    enlace: 'https://www.ine.es/consul/serie.do?s=CENSO1527214&nult=100',
  },
  {
    id: 'compraventas', titulo: 'Compraventa de viviendas', descripcion: 'Viviendas transmitidas por compraventa en el mes (Estadística de Transmisiones de Derechos de la Propiedad). Se compara con el mismo mes del año anterior.',
    unidad: 'viviendas al mes', gran: 'mes', fuente: 'INE', cod: 'ETDP1510', puntos: 24, cambioFrente: 'ano-anterior',
    enlace: 'https://www.ine.es/consul/serie.do?s=ETDP1510&nult=100',
  },
  {
    id: 'hipotecas', titulo: 'Hipotecas sobre viviendas', descripcion: 'Hipotecas constituidas sobre viviendas en el mes (Estadística de Hipotecas). Se compara con el mismo mes del año anterior.',
    unidad: 'hipotecas al mes', gran: 'mes', fuente: 'INE', cod: 'HPT34618', puntos: 24, cambioFrente: 'ano-anterior',
    enlace: 'https://www.ine.es/consul/serie.do?s=HPT34618&nult=100',
  },
  {
    id: 'ejecuciones', titulo: 'Ejecuciones hipotecarias', descripcion: 'Viviendas con ejecución hipotecaria iniciada en el trimestre. Se compara con el mismo trimestre del año anterior.',
    unidad: 'viviendas', gran: 'trimestre', fuente: 'INE', cod: 'EH219', puntos: 16, cambioFrente: 'ano-anterior',
    enlace: 'https://www.ine.es/consul/serie.do?s=EH219&nult=100',
  },
  {
    id: 'turisticas', titulo: 'Viviendas turísticas', descripcion: 'Viviendas de uso turístico registradas · estadística experimental del INE, con datos semestrales',
    unidad: 'viviendas', gran: 'mes', fuente: 'INE', cod: 'VTE71', puntos: 8,
    contexto: [{ nombre: 'Sobre el total de viviendas censadas', cod: 'VTE287', unidad: '%' }],
    enlace: 'https://www.ine.es/consul/serie.do?s=VTE71&nult=100',
  },
  {
    id: 'esfuerzo-vivienda', titulo: 'Esfuerzo en vivienda', descripcion: 'Población que destina más del 40 % de su renta disponible a gastos de vivienda · España y UE',
    unidad: '%', gran: 'anio', fuente: 'Eurostat', dataset: 'ilc_lvho07a', puntos: 12,
    filtros: { rskpovth: 'TOTAL', age: 'TOTAL', sex: 'T' },
    geo: 'ES', comparar: [{ nombre: 'UE-27', geo: 'EU27_2020' }],
    enlace: 'https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho07a/default/table?lang=es',
  },
  {
    id: 'poblacion-alquiler', titulo: 'Población en alquiler', descripcion: 'Porcentaje de la población que vive en una vivienda de alquiler · España y UE',
    unidad: '%', gran: 'anio', fuente: 'Eurostat', dataset: 'ilc_lvho02', puntos: 12,
    filtros: { rskpovth: 'TOTAL', hhcomp: 'TOTAL', tenure: 'RENT' },
    geo: 'ES', comparar: [{ nombre: 'UE-27', geo: 'EU27_2020' }],
    enlace: 'https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho02/default/table?lang=es',
  },

  // ---- Salarios ----
  {
    id: 'coste-salarial', titulo: 'Coste salarial', descripcion: 'Coste salarial total por trabajador y mes (Encuesta Trimestral de Coste Laboral). Se compara con el mismo trimestre del año anterior por la estacionalidad (pagas extra).',
    unidad: '€ al mes', gran: 'trimestre', fuente: 'INE', cod: 'ETCL67', puntos: 16, cambioFrente: 'ano-anterior',
    enlace: 'https://www.ine.es/consul/serie.do?s=ETCL67&nult=100',
  },
  {
    id: 'salario-anual', titulo: 'Salario medio anual', descripcion: 'Ganancia bruta media anual por trabajador (Encuesta Anual de Estructura Salarial) · dato anual',
    unidad: '€ al año', gran: 'anio', fuente: 'INE', cod: 'EAES741', puntos: 8,
    enlace: 'https://www.ine.es/consul/serie.do?s=EAES741&nult=100',
  },
  {
    id: 'smi', titulo: 'Salario mínimo', descripcion: 'Salario mínimo bruto mensual, en 12 pagas equivalentes · España y países vecinos · Eurostat',
    unidad: '€ al mes', gran: 'semestre', fuente: 'Eurostat', dataset: 'earn_mw_cur', puntos: 14,
    filtros: { currency: 'EUR' },
    geo: 'ES', comparar: [{ nombre: 'Alemania', geo: 'DE' }, { nombre: 'Francia', geo: 'FR' }, { nombre: 'Portugal', geo: 'PT' }],
    enlace: 'https://ec.europa.eu/eurostat/databrowser/view/earn_mw_cur/default/table?lang=es',
  },
];

const GRUPOS = {
  ipc: 'Economía', paro: 'Economía', poblacion: 'Economía', pib: 'Economía', 'paro-ue': 'Economía',
  vivienda: 'Vivienda', 'vivienda-ue': 'Vivienda', alquiler: 'Vivienda', 'alquiler-ref': 'Vivienda',
  'viviendas-vacias': 'Vivienda', compraventas: 'Vivienda', hipotecas: 'Vivienda', ejecuciones: 'Vivienda',
  turisticas: 'Vivienda', 'esfuerzo-vivienda': 'Vivienda', 'poblacion-alquiler': 'Vivienda',
  'coste-salarial': 'Salarios', 'salario-anual': 'Salarios', smi: 'Salarios',
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

async function json(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Pantheon-datos/1.0 (agregador abierto)', Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} en ${new URL(url).host}`);
  return r.json();
}

// ---- INE ----
function etiquetaIne(anyo, periodo, gran) {
  if (gran === 'mes') return `${MESES[periodo - 1]} ${anyo}`;
  if (gran === 'anio') return String(anyo);
  if (periodo >= 19 && periodo <= 22) return `T${periodo - 18} ${anyo}`;
  throw new Error(`Periodo INE inesperado (${periodo}) para granularidad ${gran}`);
}

async function ine(ind) {
  const d = await json(`${INE}${ind.cod}?nult=${ind.puntos}`);
  const serie = d.Data
    .filter((x) => x.Valor != null && !x.Secreto)
    .map((x) => ({ p: `${x.Anyo}-${String(x.FK_Periodo).padStart(2, '0')}`, etq: etiquetaIne(x.Anyo, x.FK_Periodo, ind.gran), v: x.Valor }));
  // Cifras de contexto (p. ej. el total de viviendas junto a las vacías): se guarda el último valor tal cual.
  const contexto = [];
  for (const c of ind.contexto ?? []) {
    const dc = await json(`${INE}${c.cod}?nult=1`);
    const p = dc.Data.filter((x) => x.Valor != null).at(-1);
    if (p) contexto.push({ nombre: c.nombre, unidad: c.unidad, codigo: c.cod, v: p.Valor, etq: etiquetaIne(p.Anyo, p.FK_Periodo, ind.gran) });
  }
  return { serie, contexto, nombreOficial: d.Nombre.trim(), actualizadoFuente: null };
}

// ---- Eurostat (JSON-stat 2.0) ----
function etiquetaEurostat(t) {
  let m = t.match(/^(\d{4})-(\d{2})$/); if (m) return `${MESES[Number(m[2]) - 1]} ${m[1]}`;
  m = t.match(/^(\d{4})-Q(\d)$/); if (m) return `T${m[2]} ${m[1]}`;
  m = t.match(/^(\d{4})-S(\d)$/); if (m) return `S${m[2]} ${m[1]}`;
  return t;
}

function extraerGeo(d, geo, puntos) {
  const pos = d.dimension.geo.category.index[geo];
  if (pos == null) throw new Error(`Eurostat no devolvió datos para ${geo}`);
  const tiempo = Object.entries(d.dimension.time.category.index).sort((a, b) => a[1] - b[1]);
  // Pasos (strides) de la matriz plana; las dimensiones distintas de geo y time miden 1.
  const pasos = {}; let acum = 1;
  for (let i = d.id.length - 1; i >= 0; i--) { pasos[d.id[i]] = acum; acum *= d.size[i]; }
  const serie = tiempo
    .map(([t, ti]) => ({ p: t, etq: etiquetaEurostat(t), v: d.value[String(pos * pasos.geo + ti * pasos.time)] }))
    .filter((x) => x.v != null);
  return serie.slice(-puntos);
}

async function eurostat(ind) {
  const comparar = ind.comparar ?? [];
  const qs = new URLSearchParams({ format: 'JSON', lastTimePeriod: String(ind.puntos + 4), ...ind.filtros });
  [ind.geo, ...comparar.map((c) => c.geo)].forEach((g) => qs.append('geo', g));
  const d = await json(`${EUROSTAT}${ind.dataset}?${qs}`);
  return {
    serie: extraerGeo(d, ind.geo, ind.puntos),
    nombreOficial: d.label,
    actualizadoFuente: d.updated ?? null,
    comparaciones: comparar.map((c) => ({ nombre: c.nombre, serie: extraerGeo(d, c.geo, ind.puntos) })),
  };
}

// ---- Ejecución ----
let anteriores = [];
try { anteriores = JSON.parse(await readFile(join(SALIDA, 'datos.json'), 'utf8')).indicadores ?? []; } catch {}

const resultados = await Promise.allSettled(INDICADORES.map((i) => (i.fuente === 'INE' ? ine(i) : eurostat(i))));
const ahora = new Date().toISOString();
const indicadores = [];
const estado = {};

resultados.forEach((r, k) => {
  const ind = INDICADORES[k];
  if (r.status === 'fulfilled' && r.value.serie.length >= 1) {
    const { id, titulo, descripcion, unidad, gran, fuente, enlace } = ind;
    indicadores.push({
      id, titulo, descripcion, unidad, gran, fuente, enlace,
      grupo: GRUPOS[id] ?? 'Economía',
      cambioFrente: ind.cambioFrente ?? 'anterior',
      codigo: ind.cod ?? ind.dataset,
      nombreOficial: r.value.nombreOficial,
      actualizadoFuente: r.value.actualizadoFuente,
      descargado: ahora,
      serie: r.value.serie,
      comparaciones: r.value.comparaciones ?? [],
      contexto: r.value.contexto ?? [],
    });
    estado[id] = { ok: true };
    const cmp = (r.value.comparaciones ?? []).map((c) => `${c.nombre} ${c.serie.at(-1).v}`).join(', ');
    console.log(`✔ ${titulo}: ${r.value.serie.at(-1).etq} = ${r.value.serie.at(-1).v}${cmp ? ` (${cmp})` : ''}`);
  } else {
    const motivo = r.status === 'fulfilled' ? 'serie vacía' : String(r.reason?.message ?? r.reason);
    const previo = anteriores.find((x) => x.id === ind.id);
    if (previo) indicadores.push(previo);
    estado[ind.id] = { ok: false, error: motivo, conservado: Boolean(previo) };
    console.error(`✘ ${ind.titulo}: ${motivo}${previo ? ' (se conserva el dato anterior)' : ''}`);
  }
});

if (indicadores.length === 0) { console.error('Ningún indicador disponible; no se toca el archivo anterior.'); process.exit(1); }

const datos = {
  actualizado: ahora,
  fuentes: [
    { id: 'INE', nombre: 'Instituto Nacional de Estadística', url: 'https://www.ine.es' },
    { id: 'Eurostat', nombre: 'Eurostat · Oficina Estadística de la UE', url: 'https://ec.europa.eu/eurostat' },
  ],
  estado,
  indicadores,
};

await mkdir(SALIDA, { recursive: true });
await writeFile(join(SALIDA, 'datos.json'), JSON.stringify(datos, null, 1));
await writeFile(join(SALIDA, 'datos.js'), `window.PANTHEON_DATOS = ${JSON.stringify(datos)};\n`);
console.log(`Guardados ${indicadores.length} indicadores en docs/`);
