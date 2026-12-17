import type { Carrera } from '../../services/comision-service/comision-service';


export const PALETA_CARRERAS = [
  '#F6A6A6',
  '#A8C7E8',
  '#91D5C5',
  '#F7C7A3',
  '#C9B6E4',
  '#F2DFA7',
  '#F2A4A4',
  '#A9B5EE',
  '#C6D3A3',
  '#BDE8D5',
  '#C9B7C9',
  '#F8C69A',
  '#A5DCE8',
  '#AED1B3',
  '#DABBEF',
  '#D9A5A0',
  '#A3CBE3',
  '#DFC29F',
  '#F4AAC6',
  '#BDD4A7',
  '#A4C9D8',
  '#F7DCA4',
  '#B1C4D8',
  '#D3A9A9',
  '#CDD3D8',
] as const;


export const COLOR_EVENTO = '#81b9f8';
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
