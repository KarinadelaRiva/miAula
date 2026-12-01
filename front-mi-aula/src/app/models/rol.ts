export interface Rol {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  permisos: string[];
}

export interface RolRequest {
  codigo: string;
  nombre: string;
  descripcion: string;
  permisos: string[];
}
