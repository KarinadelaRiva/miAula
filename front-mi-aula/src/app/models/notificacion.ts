export type TipoNotificacion =
  | 'SOLICITUD_CREADA'
  | 'SOLICITUD_ESTADO_CAMBIADO'
  | 'SOLICITUD_GESTIONADA'
  | 'RESERVA_ASIGNADA'
  | 'RESERVA_FINALIZADA_ANTICIPADAMENTE'
  | 'RESERVA_PROXIMA_A_VENCER';

export type TipoReferenciaNotificacion =
  | 'SOLICITUD'
  | 'RESERVA';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  fechaCreacion: string;
  leida: boolean;
  fechaLectura: string | null;
  referenciaTipo: TipoReferenciaNotificacion | null;
  referenciaId: number | null;
  urlDestino: string | null;
}

export interface NotificacionesCount {
  cantidad: number;
}