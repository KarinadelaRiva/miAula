import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { esCodigoValido, normalizarCodigo } from '../../../shared/codigo';
import { ComisionService } from '../../../services/comision-service/comision-service';
import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { PermisoService } from '../../../services/permiso-service';

interface Usuario {
  id: string | number;
  nombre: string;
  apellido: string;
  email: string;
  roles: string[];
  activo: boolean;
}

interface Comision {
  id: number;
  codigo: string;
  nombre: string;
  materiaNombre: string;
  materiaId: number;
  carreraNombre: string;
  carreraId: number;
  profesorNombre: string;
  profesorId: number;
  cantidadEstudiantes: number;
  activo: boolean;
}

@Component({
  selector: 'app-administrar-comisiones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './administrar-comisiones.html',
  styleUrl: './administrar-comisiones.css'
})
export class AdministrarComisiones implements OnInit {
  readonly permisoService = inject(PermisoService);

  comisiones: Comision[] = [];
  comisionesFiltradas: Comision[] = [];
  comisionesPaginadas: Comision[] = [];

  profesores: Usuario[] = [];

  busqueda = '';
  filtroEstado = 'activas';
  paginaActual = 1;
  readonly limite = 8;

  comisionEditando: Comision | null = null;
  mensaje = '';
  mensajeErrorCapacidad = '';
  mostrarAdvertenciaCapacidad = false;
  actualizandoEdicion = false;

  mostrarConfirmacionEstado = false;
  comisionSeleccionada: Comision | null = null;
  actualizandoEstado = false;

  constructor(
    private cdr: ChangeDetectorRef,
    private usuarioService: UsuarioService,
    private comisionService: ComisionService
  ) {}

  ngOnInit(): void {
    this.cargarComisiones();
    this.cargarProfesores();
  }

  private cargarProfesores(): void {
    this.usuarioService.getAll().subscribe({
      next: (data) => {
        this.profesores = data.filter(usuario =>
          usuario.roles?.includes('profesor') &&
          usuario.activo
        );
      },
      error: (error) => {
        console.error('Error cargando usuarios:', error);
      }
    });
  }

  cargarComisiones(): void {
    this.comisionService.getAll().subscribe({
      next: (data) => {
        this.comisiones = data;
        this.buscar();
        this.cdr.markForCheck();

        console.log(
          'Comisiones cargadas:',
          this.comisiones
        );
      },

      error: (error) => {
        console.error(
          'Error cargando comisiones:',
          error
        );

        this.comisiones = [];
        this.comisionesFiltradas = [];
        this.comisionesPaginadas = [];
        this.paginaActual = 1;

        this.mensaje =
          'No se pudieron cargar las comisiones.';
        this.cdr.markForCheck();
      }
    });
  }

  buscar(): void {

    const texto =
      this.busqueda
        .toLowerCase()
        .trim();

    console.log(
      'Texto buscado:',
      texto
    );

    this.comisionesFiltradas = this.comisiones.filter(comision => {
      const coincideTexto =
        !texto ||
        comision.nombre.toLowerCase().includes(texto) ||
        comision.materiaNombre.toLowerCase().includes(texto) ||
        comision.carreraNombre.toLowerCase().includes(texto) ||
        comision.profesorNombre.toLowerCase().includes(texto);
      const coincideEstado =
        this.filtroEstado === 'todas' ||
        (this.filtroEstado === 'activas' && comision.activo) ||
        (this.filtroEstado === 'inactivas' && !comision.activo);

      return coincideTexto && coincideEstado;
    });

    this.paginaActual = 1;
    this.actualizarComisionesPaginadas();
  }

  get totalPaginas(): number {
    return Math.ceil(this.comisionesFiltradas.length / this.limite);
  }

  siguientePagina(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual += 1;
      this.actualizarComisionesPaginadas();
    }
  }

  anteriorPagina(): void {
    if (this.paginaActual > 1) {
      this.paginaActual -= 1;
      this.actualizarComisionesPaginadas();
    }
  }

  private actualizarComisionesPaginadas(): void {
    const inicio = (this.paginaActual - 1) * this.limite;
    this.comisionesPaginadas = this.comisionesFiltradas.slice(
      inicio,
      inicio + this.limite
    );
  }

  editarComision(comision: Comision): void {
    this.comisionEditando = {
      ...comision
    };

    this.mensaje = '';
    this.cdr.markForCheck();
  }

  cancelarEdicion(): void {
    if (this.actualizandoEdicion) {
      return;
    }
    this.comisionEditando = null;
    this.mostrarAdvertenciaCapacidad = false;
    this.mensajeErrorCapacidad = '';
  }

  cerrarAdvertenciaCapacidad(): void {
    if (this.actualizandoEdicion) {
      return;
    }
    this.mostrarAdvertenciaCapacidad = false;
    this.mensajeErrorCapacidad = '';
  }

  private esConflictoCapacidadEspacio(error: unknown): boolean {
    return error instanceof HttpErrorResponse
      && error.status === 409
      && error.error
      && typeof error.error === 'object'
      && error.error.codigo === 'COMISION_CAPACIDAD_ESPACIO';
  }

  guardarEdicion(confirmarAumento = false): void {
    if (!this.comisionEditando || this.actualizandoEdicion) {
      return;
    }

    if (
      !this.comisionEditando.nombre.trim()
      ||
      !this.comisionEditando.codigo
      ||
      !this.comisionEditando.cantidadEstudiantes
      ||
      !this.comisionEditando.profesorId
    ) {

      this.mostrarMensaje('Completá todos los campos.');

      return;
    }

    if (!esCodigoValido(this.comisionEditando.codigo)) {
      this.mostrarMensaje(
        'El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.'
      );
      return;
    }

    const comisionActualizada = {
      id: this.comisionEditando.id,
      codigo: normalizarCodigo(this.comisionEditando.codigo),
      nombre: this.comisionEditando.nombre,
      carreraId: this.comisionEditando.carreraId,
      profesorId: this.comisionEditando.profesorId,
      cantidadEstudiantes: this.comisionEditando.cantidadEstudiantes
    };

    this.actualizandoEdicion = true;
    this.comisionService.actualizar(comisionActualizada, confirmarAumento).subscribe({
      next: () => {
        this.actualizandoEdicion = false;
        this.mostrarAdvertenciaCapacidad = false;
        this.mensajeErrorCapacidad = '';
        this.mostrarMensaje('Comisión actualizada correctamente.');

        this.comisionEditando = null;

        this.cargarComisiones();
      },

      error: (error) => {
        console.error(error);

        this.actualizandoEdicion = false;
        if (!confirmarAumento && this.esConflictoCapacidadEspacio(error)) {
          this.mensaje = '';
          this.mensajeErrorCapacidad = '';
          this.mostrarAdvertenciaCapacidad = true;
          this.cdr.markForCheck();
          return;
        }

        if (confirmarAumento) {
          this.mensajeErrorCapacidad = this.obtenerMensajeError(error);
          this.cdr.markForCheck();
          return;
        }

        this.mostrarMensaje(this.obtenerMensajeError(error));
      }
    });
  }

  private mostrarMensaje(mensaje: string): void {
    this.mensaje = mensaje;
    this.cdr.markForCheck();
  }

  private obtenerMensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body: unknown = error.error;

      if (typeof body === 'string' && body.trim()) {
        return body;
      }

      if (body && typeof body === 'object') {
        const mensajes = Object.values(body).filter(
          (valor): valor is string =>
            typeof valor === 'string' && valor.trim().length > 0
        );

        if (mensajes.length > 0) {
          return mensajes.join(' ');
        }
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Verificá tu conexión e intentá nuevamente.';
      }

      return `No se pudo actualizar la comisión (error ${error.status}).`;
    }

    return 'Ocurrió un error inesperado al actualizar la comisión.';
  }

  abrirConfirmacionEstado(comision: Comision): void {
    this.comisionSeleccionada = comision;
    this.mostrarConfirmacionEstado = true;
    this.mensaje = '';
  }

  cerrarConfirmacionEstado(): void {
    if (this.actualizandoEstado) {
      return;
    }

    this.mostrarConfirmacionEstado = false;
    this.comisionSeleccionada = null;
    this.mensaje = '';
  }

  confirmarCambioEstado(): void {
    if (!this.comisionSeleccionada || this.actualizandoEstado) {
      return;
    }

    const { id, activo } = this.comisionSeleccionada;
    const nuevoEstado = !activo;
    this.actualizandoEstado = true;
    this.mensaje = '';

    const solicitud = activo
      ? this.comisionService.desactivar(id)
      : this.comisionService.activar(id);

    solicitud.subscribe({
      next: () => {
        this.actualizandoEstado = false;
        this.mostrarConfirmacionEstado = false;
        this.comisionSeleccionada = null;
        this.mensaje = nuevoEstado
          ? 'Comisión habilitada correctamente.'
          : 'Comisión deshabilitada correctamente.';
        this.cargarComisiones();
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error actualizando el estado de la comisión:', error);
        this.actualizandoEstado = false;
        this.mensaje = this.obtenerMensajeError(error);
        this.cdr.markForCheck();
      }
    });
  }
}