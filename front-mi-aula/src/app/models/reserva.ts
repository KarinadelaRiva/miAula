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

export interface ReservaDetalle {
  id: number;
  activo: boolean;
  diaDeLaSemana: string;
  fechaInicio: string;
  fechaFin: string;
  horaInicio: string;
  horaFin: string;
  comentario: string | null;
  solicitudId: number | null;
  solicitudEstado: string | null;
  fechaHoraSolicitud: string | null;
  comentarioSolicitante: string | null;
  comentarioAdmin: string | null;
  solicitanteId: number;
  solicitanteNombre: string;
  solicitanteEmail: string;
  espacioId: number;
  espacioCodigo: string;
  espacioNombre: string;
  espacioCapacidad: number;
  espacioPiso: number;
  espacioActivo: boolean;
  comisionId: number | null;
  comisionCodigo: string | null;
  comisionNombre: string | null;
  cantidadEstudiantes: number | null;
  materiaNombre: string | null;
  carreraNombre: string | null;
  profesorId: number | null;
  profesorNombre: string | null;
  eventoId: number | null;
  eventoCodigo: string | null;
  eventoNombre: string | null;
  descripcionEvento: string | null;
  participantesMaximos: number | null;
  organizadorId: number | null;
  organizadorNombre: string | null;
  organizadorEmail: string | null;
  recursos: ReservaRecursoDetalle[];
}

export interface ReservaRecursoDetalle {
  recursoId: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  cantidadReservada: number;
}
