import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Rol, RolRequest } from '../../../models/rol';
import { RolService } from '../../../services/rol-service/rol-service';
import { PermisoService } from '../../../services/permiso-service';

interface GrupoPermisos {
  entidad: string;
  permisos: string[];
}

@Component({
  selector: 'app-administrar-roles',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './administrar-roles.html',
  styleUrl: './administrar-roles.css',
})
export class AdministrarRoles implements OnDestroy, OnInit {
  readonly permisoService = inject(PermisoService);
  private readonly rolService = inject(RolService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  roles: Rol[] = [];
  permisosDisponibles: string[] = [];
  busqueda = '';
  filtroEstado = 'activos';
  cargando = true;
  guardando = false;
  mensaje = '';
  erroresEdicion: string[] = [];
  erroresEliminacion: string[] = [];
  rolEditando: Rol | null = null;
  codigoEditado = '';
  nombreEditado = '';
  descripcionEditada = '';
  permisosEditados = new Set<string>();
  rolSeleccionado: Rol | null = null;
  rolPermisosModal: Rol | null = null;
  mostrarConfirmacionEliminacion = false;
  eliminandoRol = false;
  private mensajeExitoTimeout?: ReturnType<typeof setTimeout>;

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

  get rolesFiltrados(): Rol[] {
    const texto = this.busqueda.trim().toLocaleLowerCase();
    return this.roles.filter((rol) => {
      const coincideTexto =
        !texto ||
        rol.codigo.toLocaleLowerCase().includes(texto) ||
        rol.nombre.toLocaleLowerCase().includes(texto);
      const coincideEstado =
        this.filtroEstado === 'todos' ||
        (this.filtroEstado === 'activos' && rol.activo) ||
        (this.filtroEstado === 'inactivos' && !rol.activo);
      return coincideTexto && coincideEstado;
    });
  }

  get gruposPermisos(): GrupoPermisos[] {
    return this.agruparPermisos(this.permisosDisponibles);
  }

  get gruposPermisosAsignados(): GrupoPermisos[] {
    return this.agruparPermisos(this.rolPermisosModal?.permisos ?? []);
  }

  esRolPredeterminado(rol: Rol): boolean {
    return ['ADMIN', 'PROFE'].includes(rol.codigo.toUpperCase());
  }

  private agruparPermisos(permisos: string[]): GrupoPermisos[] {
    const grupos = new Map<string, string[]>();
    for (const permiso of permisos) {
      const separador = permiso.lastIndexOf('_');
      const entidad = permiso.slice(0, separador);
      const grupo = grupos.get(entidad) ?? [];
      grupo.push(permiso);
      grupos.set(entidad, grupo);
    }

    return [...grupos.entries()]
      .map(([entidad, permisosGrupo]) => ({
        entidad: this.nombresEntidad[entidad] ?? entidad,
        permisos: permisosGrupo,
      }))
      .sort((a, b) => a.entidad.localeCompare(b.entidad, 'es'));
  }

  ngOnInit(): void {
    const mensajeExito = this.router.getCurrentNavigation()?.extras.state?.['mensajeExito'];
    this.cargarDatos();
    if (typeof mensajeExito === 'string') {
      this.mensaje = mensajeExito;
      this.mensajeExitoTimeout = setTimeout(() => {
        if (this.mensaje === mensajeExito) {
          this.mensaje = '';
          this.cdr.detectChanges();
        }
      }, 5000);
    }
  }

  ngOnDestroy(): void {
    if (this.mensajeExitoTimeout) {
      clearTimeout(this.mensajeExitoTimeout);
    }
  }

  cargarDatos(): void {
    this.cargando = true;
    this.mensaje = '';
    this.rolService.obtenerTodos().subscribe({
      next: (roles) => {
        this.roles = roles;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando roles:', error);
        this.roles = [];
        this.cargando = false;
        this.mensaje = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los roles.'
        );
        this.cdr.detectChanges();
      },
    });
    this.rolService.obtenerPermisos().subscribe({
      next: (permisos) => {
        this.permisosDisponibles = permisos;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando permisos:', error);
        this.mensaje = this.obtenerMensajeError(
          error,
          'No se pudieron cargar los permisos para editar los roles.'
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

  abrirModalPermisos(rol: Rol): void {
    this.rolPermisosModal = rol;
  }

  cerrarModalPermisos(): void {
    this.rolPermisosModal = null;
  }

  editarRol(rol: Rol): void {
    this.rolEditando = rol;
    this.codigoEditado = rol.codigo;
    this.nombreEditado = rol.nombre;
    this.descripcionEditada = rol.descripcion ?? '';
    this.permisosEditados = new Set(rol.permisos);
    this.mensaje = '';
    this.erroresEdicion = [];
  }

  cancelarEdicion(): void {
    if (this.guardando) {
      return;
    }
    this.rolEditando = null;
    this.permisosEditados.clear();
    this.erroresEdicion = [];
  }

  cambiarPermiso(permiso: string, event: Event): void {
    const seleccionado = (event.target as HTMLInputElement).checked;
    if (seleccionado) {
      this.permisosEditados.add(permiso);
      if (permiso === 'SOLICITUD_CREAR') {
        for (const permisoRelacionado of ['SOLICITUD_ME', 'COMISION_ME', 'RESERVA_ME', 'EVENTO_ME']) {
          if (this.permisosDisponibles.includes(permisoRelacionado)) {
            this.permisosEditados.add(permisoRelacionado);
          }
        }
      } else if (permiso === 'SOLICITUD_PROCESAR') {
        if (this.permisosDisponibles.includes('SOLICITUD_BDD')) {
          this.permisosEditados.add('SOLICITUD_BDD');
        }
      } else if (
        ['_CREAR', '_EDITAR', '_ELIMINAR'].includes(permiso.slice(permiso.lastIndexOf('_'))) &&
        !permiso.startsWith('SOLICITUD_')
      ) {
        const accion = permiso.slice(permiso.lastIndexOf('_'));
        const permisoBaseDatos = `${permiso.slice(0, -accion.length)}_BDD`;
        if (this.permisosDisponibles.includes(permisoBaseDatos)) {
          this.permisosEditados.add(permisoBaseDatos);
        }
      }
      if (permiso === 'USUARIO_CREAR' || permiso === 'USUARIO_EDITAR') {
        if (this.permisosDisponibles.includes('ROL_BDD')) {
          this.permisosEditados.add('ROL_BDD');
        }
      }
    } else {
      this.permisosEditados.delete(permiso);
      if (permiso === 'SOLICITUD_CREAR') {
        this.permisosEditados.delete('SOLICITUD_ME');
      }
      if (permiso === 'SOLICITUD_BDD') {
        this.permisosEditados.delete('SOLICITUD_PROCESAR');
      } else if (permiso.endsWith('_BDD')) {
        const entidad = permiso.slice(0, -'_BDD'.length);
        for (const accion of ['CREAR', 'EDITAR', 'ELIMINAR']) {
          this.permisosEditados.delete(`${entidad}_${accion}`);
        }
      }
      if (permiso === 'ROL_BDD') {
        this.permisosEditados.delete('USUARIO_CREAR');
        this.permisosEditados.delete('USUARIO_EDITAR');
      }
      if (permiso === 'SOLICITUD_ME') {
        this.permisosEditados.delete('SOLICITUD_CREAR');
      }
      if (permiso === 'COMISION_ME' || permiso === 'RESERVA_ME') {
        this.permisosEditados.delete('SOLICITUD_CREAR');
      }
    }
  }

  guardarEdicion(): void {
    if (!this.rolEditando) {
      return;
    }
    this.erroresEdicion = [];

    const codigo = this.codigoEditado.trim().toUpperCase();
    const nombre = this.nombreEditado.trim();
    const descripcion = this.descripcionEditada.trim();

    if (!/^[A-Z0-9]{1,6}$/.test(codigo)) {
      this.mensaje = 'El código debe tener entre 1 y 6 caracteres alfanuméricos.';
      return;
    }
    if (!nombre || nombre.length > 30) {
      this.mensaje = 'Ingresá un nombre de hasta 30 caracteres.';
      return;
    }
    if (descripcion.length > 250) {
      this.mensaje = 'La descripción no puede superar los 250 caracteres.';
      return;
    }
    if (this.permisosEditados.size === 0) {
      this.mensaje = 'El rol debe tener al menos un permiso.';
      return;
    }

    const rol: RolRequest = {
      codigo,
      nombre,
      descripcion,
      permisos: [...this.permisosEditados],
    };

    this.guardando = true;
    this.mensaje = '';
    this.rolService.actualizar(this.rolEditando.id, rol).subscribe({
      next: () => {
        this.guardando = false;
        this.rolEditando = null;
        this.erroresEdicion = [];
        this.cargarDatos();
        this.mensaje = 'Rol actualizado correctamente.';
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error actualizando el rol:', error);
        this.guardando = false;
        const resultado = this.obtenerMensajeConDetalles(
          error,
          'No se pudo actualizar el rol.'
        );
        this.mensaje = resultado.mensaje;
        this.erroresEdicion = resultado.detalles;
        this.cdr.detectChanges();
      },
    });
  }

  abrirConfirmacionEliminacion(rol: Rol): void {
    if (this.esRolPredeterminado(rol)) {
      this.mensaje = 'No se pueden eliminar los roles predeterminados del sistema.';
      return;
    }
    this.rolSeleccionado = rol;
    this.mostrarConfirmacionEliminacion = true;
    this.mensaje = '';
    this.erroresEliminacion = [];
  }

  cancelarEliminacion(): void {
    if (this.eliminandoRol) {
      return;
    }
    this.rolSeleccionado = null;
    this.mostrarConfirmacionEliminacion = false;
    this.erroresEliminacion = [];
  }

  confirmarEliminacion(): void {
    if (!this.rolSeleccionado) {
      return;
    }
    const rol = this.rolSeleccionado;
    if (this.esRolPredeterminado(rol)) {
      this.mensaje = 'No se pueden eliminar los roles predeterminados del sistema.';
      this.mostrarConfirmacionEliminacion = false;
      this.rolSeleccionado = null;
      return;
    }
    this.eliminandoRol = true;
    this.mensaje = '';
    this.erroresEliminacion = [];
    this.rolService.eliminar(rol.id).subscribe({
      next: () => {
        this.eliminandoRol = false;
        this.rolSeleccionado = null;
        this.mostrarConfirmacionEliminacion = false;
        this.erroresEliminacion = [];
        this.cargarDatos();
        this.mensaje = 'Rol eliminado definitivamente.';
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error eliminando definitivamente el rol:', error);
        this.eliminandoRol = false;
        const resultado = this.obtenerMensajeConDetalles(
          error,
          'No se pudo eliminar el rol.'
        );
        this.mensaje = resultado.mensaje;
        this.erroresEliminacion = resultado.detalles;
        this.cdr.detectChanges();
      },
    });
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

  private obtenerMensajeConDetalles(
    error: HttpErrorResponse,
    alternativa: string
  ): { mensaje: string; detalles: string[] } {
    const mensaje = this.obtenerMensajeError(error, alternativa);
    if (!error.error || typeof error.error !== 'object' || Array.isArray(error.error)) {
      return { mensaje, detalles: [] };
    }

    const cuerpo = error.error as Record<string, unknown>;
    const detalles = Array.isArray(cuerpo['errores'])
      ? cuerpo['errores'].filter(
          (valor): valor is string => typeof valor === 'string' && valor.trim().length > 0
        )
      : [];
    return { mensaje, detalles };
  }
}
