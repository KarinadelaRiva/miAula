import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { RolService } from '../../../services/rol-service/rol-service';
import { RolRequest } from '../../../models/rol';

interface GrupoPermisos {
  entidad: string;
  permisos: string[];
}

@Component({
  selector: 'app-registrar-rol',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './registrar-rol.html',
  styleUrl: './registrar-rol.css',
})
export class RegistrarRol implements OnInit {
  private readonly rolService = inject(RolService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  codigo = '';
  nombre = '';
  descripcion = '';
  permisosDisponibles: string[] = [];
  permisosSeleccionados = new Set<string>();
  guardando = false;
  cargandoPermisos = true;
  mensajeError = '';
  mensajeExito = '';

  private readonly nombresEntidad: Record<string, string> = {
    ATRIBUTO: 'Atributos',
    CARRERA: 'Carreras',
    COMISION: 'Comisiones',
    ESPACIO: 'Espacios',
    EVENTO: 'Eventos',
    MATERIA: 'Materias',
    RECURSO: 'Recursos',
    RESERVA: 'Reservas',
    ROL: 'Roles',
    SOLICITUD: 'Solicitudes',
    USUARIO: 'Usuarios',
  };

  private readonly nombresAccion: Record<string, string> = {
    CREAR: 'Crear',
    ELIMINAR: 'Eliminar',
    EDITAR: 'Editar',
    BDD: 'Base de datos',
  };

  private readonly nombresPermiso: Record<string, string> = {
    COMISION_ME: 'Ver mis comisiones',
    EVENTO_ME: 'Ver mis eventos',
    RESERVA_ME: 'Ver mis reservas',
    SOLICITUD_ME: 'Ver mis solicitudes',
    SOLICITUD_PROCESAR: 'Procesar',
  };

  get gruposPermisos(): GrupoPermisos[] {
    const grupos = new Map<string, string[]>();

    for (const permiso of this.permisosDisponibles) {
      const separador = permiso.lastIndexOf('_');
      const entidad = permiso.slice(0, separador);
      const grupo = grupos.get(entidad) ?? [];
      grupo.push(permiso);
      grupos.set(entidad, grupo);
    }

    return [...grupos.entries()].map(([entidad, permisos]) => ({
      entidad: this.nombresEntidad[entidad] ?? entidad,
      permisos,
    }));
  }

  ngOnInit(): void {
    this.rolService.obtenerPermisos().subscribe({
      next: (permisos) => {
        this.permisosDisponibles = permisos;
        this.cargandoPermisos = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando permisos:', error);
        this.cargandoPermisos = false;
        this.mensajeError = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los permisos disponibles.'
        );
        this.cdr.detectChanges();
      },
    });
  }

  nombrePermiso(permiso: string): string {
    if (this.nombresPermiso[permiso]) {
      return this.nombresPermiso[permiso];
    }

    const accion = permiso.slice(permiso.lastIndexOf('_') + 1);
    return this.nombresAccion[accion] ?? accion;
  }

  cambiarPermiso(permiso: string, event: Event): void {
    const seleccionado = (event.target as HTMLInputElement).checked;
    if (seleccionado) {
      this.permisosSeleccionados.add(permiso);
      if (permiso === 'SOLICITUD_CREAR') {
        for (const permisoRelacionado of ['SOLICITUD_ME', 'COMISION_ME', 'RESERVA_ME', 'EVENTO_ME']) {
          if (this.permisosDisponibles.includes(permisoRelacionado)) {
            this.permisosSeleccionados.add(permisoRelacionado);
          }
        }
      } else if (permiso === 'SOLICITUD_PROCESAR') {
        if (this.permisosDisponibles.includes('SOLICITUD_BDD')) {
          this.permisosSeleccionados.add('SOLICITUD_BDD');
        }
      } else if (
        ['_CREAR', '_EDITAR', '_ELIMINAR'].includes(permiso.slice(permiso.lastIndexOf('_'))) &&
        !permiso.startsWith('SOLICITUD_')
      ) {
        const accion = permiso.slice(permiso.lastIndexOf('_'));
        const permisoBaseDatos = `${permiso.slice(0, -accion.length)}_BDD`;
        if (this.permisosDisponibles.includes(permisoBaseDatos)) {
          this.permisosSeleccionados.add(permisoBaseDatos);
        }
      }
      if (permiso === 'USUARIO_CREAR' || permiso === 'USUARIO_EDITAR') {
        if (this.permisosDisponibles.includes('ROL_BDD')) {
          this.permisosSeleccionados.add('ROL_BDD');
        }
      }
    } else {
      this.permisosSeleccionados.delete(permiso);
      if (permiso === 'SOLICITUD_CREAR') {
        this.permisosSeleccionados.delete('SOLICITUD_ME');
      }
      if (permiso === 'SOLICITUD_BDD') {
        this.permisosSeleccionados.delete('SOLICITUD_PROCESAR');
      } else if (permiso.endsWith('_BDD')) {
        const entidad = permiso.slice(0, -'_BDD'.length);
        for (const accion of ['CREAR', 'EDITAR', 'ELIMINAR']) {
          this.permisosSeleccionados.delete(`${entidad}_${accion}`);
        }
      }
      if (permiso === 'ROL_BDD') {
        this.permisosSeleccionados.delete('USUARIO_CREAR');
        this.permisosSeleccionados.delete('USUARIO_EDITAR');
      }
      if (permiso === 'SOLICITUD_ME') {
        this.permisosSeleccionados.delete('SOLICITUD_CREAR');
      }
      if (permiso === 'COMISION_ME' || permiso === 'RESERVA_ME') {
        this.permisosSeleccionados.delete('SOLICITUD_CREAR');
      }
    }
  }

  guardarRol(): void {
    this.mensajeError = '';
    this.mensajeExito = '';

    const codigo = this.codigo.trim().toUpperCase();
    const nombre = this.nombre.trim();
    const descripcion = this.descripcion.trim();

    if (!/^[A-Z0-9]{1,6}$/.test(codigo)) {
      this.mensajeError = 'El código debe tener entre 1 y 6 caracteres alfanuméricos.';
      return;
    }
    if (!nombre || nombre.length > 30) {
      this.mensajeError = 'Ingresá un nombre de hasta 30 caracteres.';
      return;
    }
    if (descripcion.length > 250) {
      this.mensajeError = 'La descripción no puede superar los 250 caracteres.';
      return;
    }
    if (this.permisosSeleccionados.size === 0) {
      this.mensajeError = 'Seleccioná al menos un permiso para el rol.';
      return;
    }

    const rol: RolRequest = {
      codigo,
      nombre,
      descripcion,
      permisos: [...this.permisosSeleccionados],
    };

    this.guardando = true;
    this.rolService.crear(rol).subscribe({
      next: () => {
        this.guardando = false;
        this.mensajeExito = 'Rol creado correctamente.';
        this.router.navigate(['/gestion-roles/administrar-roles'], {
          state: { mensajeExito: this.mensajeExito },
        });
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error creando el rol:', error);
        this.guardando = false;
        this.mensajeError = this.obtenerMensajeError(
          error,
          'No se pudo crear el rol.'
        );
        this.cdr.detectChanges();
      },
    });
  }

  cancelar(): void {
    this.router.navigate(['/gestion-roles/administrar-roles']);
  }

  private obtenerMensajeError(error: HttpErrorResponse, alternativa: string): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }
    if (error.error && typeof error.error === 'object') {
      const cuerpo = error.error as Record<string, unknown>;
      for (const clave of ['mensaje', 'message', 'detail', 'error']) {
        const valor = cuerpo[clave];
        if (typeof valor === 'string' && valor.trim()) {
          return valor;
        }
      }
    }
    return error.status === 0
      ? 'No se pudo conectar con el servidor. Verificá la conexión.'
      : alternativa;
  }
}
