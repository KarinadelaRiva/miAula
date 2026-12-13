export interface Reserva {
  id: string;
  activo?: boolean;
  dia: string;
  fecha_inicio: string;
  fecha_fin: string;
  hora_inicio: string;
  hora_fin: string;
  comision_id: number | null;
  evento_id?: number | null;
  aula_id: number;
  comision_nombre?: string | null;
  evento_nombre?: string | null;
  materia_nombre?: string | null;
  carrera_id?: number | null;
  carrera_nombre?: string | null;
  profesor_id?: number | null;
  profesor_nombre?: string | null;
  responsable_nombre?: string | null;
  espacio_nombre?: string | null;
  capacidad?: number;
}
