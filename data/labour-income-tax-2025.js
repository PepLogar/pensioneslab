// The part of the personal income tax (IRPF) that falls on wages, for the three labour keys of the row
// (src/shared/year-row.js: the worker's contribution, the IRPF of the wage and what is left of it).
// R · AEAT, informe anual de recaudación tributaria 2025: 94.628 of 146.734 M€, the same figures as `personalMix2025`
// of data/revenue-bases-v4.js, which carries the AEAT tables and their copies. Until PL-4.0 this figure lived in
// data/yardsticks-2026.js with others the console no longer shows; it is the same number.
export const LABOUR_INCOME_TAX = Object.freeze({
  wageShare: 0.6449,
  source: Object.freeze({
    id: 'aeat-iart-2025',
    url: 'https://www3.agenciatributaria.gob.es/static_files/AEAT/Estudios/Estadisticas/Informes_Estadisticos/Informes_Anuales_de_Recaudacion_Tributaria/Ejercicio_2025/Cuadro_2.1_es_es.xlsx',
    location: 'IRPF por tipo de renta, como `personalMix2025` de data/revenue-bases-v4.js'
  })
});
