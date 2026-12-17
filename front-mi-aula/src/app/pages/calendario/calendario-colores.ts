import type { Carrera } from '../../services/comision-service/comision-service';


export const PALETA_CARRERAS = [
  '#E63946',
  '#457B9D',
  '#2A9D8F',
  '#F4A261',
  '#8338EC',
  '#E9C46A',
  '#D62828',
  '#4361EE',
  '#606C38',
  '#B7E4C7',
  '#6D597A',
  '#FB8500',
  '#00B4D8',
  '#588157',
  '#C77DFF',
  '#8D0801',
  '#0077B6',
  '#BC6C25',
  '#F72585',
  '#90BE6D',
  '#4895A8',
  '#FFD166',
  '#577590',
  '#9B2226',
  '#ADB5BD',
] as const;


export const COLOR_EVENTO = '#FF006E';
export const COLOR_SIN_CARRERA = '#E2E8F0';

export function normalizarNombreCarrera(nombre: string): string {
  return nombre
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

export function crearMapaColoresCarreras(carreras: readonly Carrera[]): Map<string, string> {
  const nombresOrdenados = Array.from(
    new Set(carreras.map(carrera => normalizarNombreCarrera(carrera.nombre)))
  ).sort((nombreA, nombreB) =>
    nombreA.localeCompare(nombreB, 'es', { sensitivity: 'base', numeric: true })
      || nombreA.localeCompare(nombreB, 'es', { sensitivity: 'variant', numeric: true })
      || (nombreA < nombreB ? -1 : nombreA > nombreB ? 1 : 0)
  );
  const coloresPorNombre = new Map<string, string>();

  nombresOrdenados.forEach((nombre, indice) => {
    coloresPorNombre.set(nombre, PALETA_CARRERAS[indice % PALETA_CARRERAS.length]);
  });

  return coloresPorNombre;
}
