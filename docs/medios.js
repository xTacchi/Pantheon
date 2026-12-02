// Pantheon · información editorial de cada medio: resumen, accionistas y línea editorial.
// Complementa la leyenda de propiedad (que vive en scripts/actualizar.mjs). Se escribe a mano y se revisa de vez en cuando.
// Regla: cada dato lleva su fuente; si algo no se pudo comprobar, se dice.
window.PANTHEON_MEDIOS = {
  aviso: 'Las orientaciones son clasificaciones orientativas citadas de otras fuentes, no un juicio de Pantheon sobre la calidad ni la veracidad de ningún medio. Contrasta siempre con varias fuentes.',
  escala: ['Izquierda', 'Centroizquierda', 'Centro', 'Centroderecha', 'Derecha'],
  medios: {
    elpais: {
      resumen: 'Diario generalista fundado en Madrid el 4 de mayo de 1976.',
      accionistas: {
        titulo: 'Accionistas de PRISA (CNMV)',
        lista: [
          { nombre: 'Amber Capital (Joseph Oughourlian)', pct: 29.568 },
          { nombre: 'Oviedo Holdings', pct: 24.787 },
          { nombre: 'Vivendi', pct: 11.795 },
          { nombre: 'Rucandio, S.A.', pct: 7.611 },
          { nombre: 'Global Alconaba', pct: 7.076 },
          { nombre: 'Control Empresarial de Capitales', pct: 7.015 },
        ],
        nota: 'Cada porcentaje es el de la última notificación de ese accionista a la CNMV, con fechas distintas (de 2017 a 2025). No suman 100 % ni reflejan necesariamente la situación de hoy. Hay otros accionistas menores, como Banco Santander (4,1 %).',
      },
      linea: {
        texto: 'Se define como un diario independiente, de información general, con vocación europea y defensor de la democracia pluralista según principios liberales y sociales (Libro de estilo, citado en literatura académica).',
        orientacion: 1,
        base: 'Clasificación de Wikipedia (en inglés), que cita a Galluzzi (2014).',
      },
      fuentes: [
        { etq: 'CNMV · participaciones significativas de PRISA', url: 'https://www.cnmv.es/Portal/Consultas/DerechosVoto/PS_AC_INI.aspx?nif=A28297059' },
        { etq: 'PRISA · consejo de administración', url: 'https://www.prisa.com/inversores/gobierno-corporativo/' },
        { etq: 'Wikipedia · El País', url: 'https://en.wikipedia.org/wiki/El_Pa%C3%ADs' },
      ],
    },

    elmundo: {
      resumen: 'Diario generalista fundado el 23 de octubre de 1989. Lo dirige Joaquín Manso, según la web de su propietario.',
      accionistas: {
        titulo: 'Accionistas de RCS MediaGroup',
        lista: [
          { nombre: 'Urbano Cairo', pct: 60.69 },
          { nombre: 'Diego Della Valle', pct: 7.624 },
          { nombre: 'Banca Monte dei Paschi di Siena', pct: 6.546 },
        ],
        nota: 'Accionistas de RCS con más del 5 % a enero de 2026, según RCS. Están en la cima de la cadena de propiedad, no son accionistas directos. RCS controla más del 96 % de Unidad Editorial (Wikipedia; las cifras publicadas varían entre el 96,3 % y el 96,5 %).',
      },
      linea: {
        texto: 'Su propietario lo presenta como el diario generalista de referencia en España. En esta revisión no se localizó una declaración de ideario del propio medio.',
        orientacion: 3,
        base: 'Clasificación de Wikipedia (en inglés), que cita una fuente secundaria.',
      },
      fuentes: [
        { etq: 'RCS MediaGroup · accionistas', url: 'https://www.rcsmediagroup.it/en/investors/shareholders' },
        { etq: 'RCS MediaGroup · El Mundo', url: 'https://www.rcsmediagroup.it/en/attivita/unidad-editorial-e-sfera-media-group/el-mundo' },
        { etq: 'Wikipedia · El Mundo', url: 'https://en.wikipedia.org/wiki/El_Mundo_(Spain)' },
      ],
    },

    canalred: {
      resumen: 'Canal de televisión por internet, TDT y Movistar Plus+, lanzado el 6 de marzo de 2023 y dirigido por Pablo Iglesias. Cubre la política de España y América Latina. Las noticias escritas que recoge Pantheon vienen de Diario Red, el medio digital del mismo proyecto.',
      accionistas: null,
      linea: {
        texto: 'No se localizó una declaración de ideario publicada. Diario Red está presidido por Pablo Iglesias (exlíder de Podemos), con Pablo Echenique de vicepresidente y Nacho Ramos de director en España, según su propia web. Se financia con micromecenazgo y suscripciones, según Wikipedia.',
        orientacion: 0,
        base: 'Lectura de Pantheon a partir de su dirección y de sus editoriales; Wikipedia no lo clasifica.',
      },
      fuentes: [
        { etq: 'Diario Red · quiénes somos', url: 'https://www.diario-red.com/estaticas/quienes-somos.html' },
      ],
    },
  },
};
