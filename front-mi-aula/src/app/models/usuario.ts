export type RolUsuario = string;

export interface Usuario {
    id: number;
    apellido:string;
    nombre: string;
    roles: RolUsuario[];
    email: string;
    activo: boolean;
    password?: string;
}

export interface Profesor {
    id: number;
    nombre: string;
    apellido: string;
    email?: string;
}