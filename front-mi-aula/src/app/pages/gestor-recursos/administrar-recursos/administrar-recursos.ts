import { Component, inject, model, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Recurso } from '../../../models/recurso';
import { RecursoService } from '../../../services/recurso-service/recurso-service';
import { PermisoService } from '../../../services/permiso-service';
import { esCodigoValido, normalizarCodigo } from '../../../shared/codigo';

@Component({
  selector: 'app-administrar-recursos',
  imports: [RouterLink, FormsModule],
  templateUrl: './administrar-recursos.html',
  styleUrl: './administrar-recursos.css',
})
export class AdministrarRecursos {
  recursoService = inject(RecursoService);
  readonly permisoService = inject(PermisoService);

  paginaActual = signal(1);
  limite = 8;
  totalPaginas = signal(0);
  filtroBusqueda = model('');
  filtroEstado = model<string | boolean>('true');
  recursoSeleccionado = signal<Recurso | null>(null);
  listaRecursos = signal<Recurso[]>([]);
  recursoEditando = signal<Recurso | null>(null);
  actualizandoEstado = signal(false);
  actualizandoEdicion = signal(false);
  mostrarConfirmacionReduccion = signal(false);
  codigoEditado = '';
  nombreEditado = '';
  descripcionEditada = '';
  cantidadEditada = 0;
  mensaje = signal('');
  mensajeExitoso = signal(false);
  mensajeErrorBajaForzada = signal('');

  ngOnInit() {
    this.cargarRecursos();
  }

  cargarRecursos() {
    this.recursoService
      .obtenerRecursosPaginados(this.paginaActual(), this.limite, this.filtroBusqueda(), this.filtroEstado())
      .subscribe({
        next: ({ recursos, total }) => {
          this.listaRecursos.set(recursos);
          this.totalPaginas.set(Math.ceil(total / this.limite));
        },
        error: () => {
          this.listaRecursos.set([]);
          this.totalPaginas.set(0);
        },
      });
  }

  aplicarFiltros() {
    this.paginaActual.set(1);
    this.cargarRecursos();
  }

  siguientePagina() {
    if (this.paginaActual() < this.totalPaginas()) {
      this.paginaActual.set(this.paginaActual() + 1);
      this.cargarRecursos();
    }
  }

  anteriorPagina() {
    if (this.paginaActual() > 1) {
      this.paginaActual.set(this.paginaActual() - 1);
      this.cargarRecursos();
    }
  }

  abrirModal(recurso: Recurso) {
    this.mensaje.set('');
    this.mensajeExitoso.set(false);
    this.recursoSeleccionado.set(recurso);
  }

  cerrarModal() {
    if (this.actualizandoEstado()) return;
    this.recursoSeleccionado.set(null);
    this.mensaje.set('');
    this.mensajeExitoso.set(false);
  }

  deshabilitar() {
    const recurso = this.recursoSeleccionado();
    if (!recurso || this.actualizandoEstado()) return;

    this.actualizandoEstado.set(true);
    this.recursoService.eliminarById(recurso.id).subscribe({
      next: () => {
        this.actualizandoEstado.set(false);
        this.cerrarModal();
        this.cargarRecursos();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error deshabilitando el recurso:', error);
        this.actualizandoEstado.set(false);
        this.mensajeExitoso.set(false);
        this.mensaje.set(this.obtenerMensajeError(error, 'No se pudo deshabilitar el recurso.'));
      },
    });
  }

  reactivar() {
    const recurso = this.recursoSeleccionado();
    if (!recurso || this.actualizandoEstado()) return;

    this.actualizandoEstado.set(true);
    this.recursoService.reactivarById(recurso.id).subscribe({
      next: () => {
        this.actualizandoEstado.set(false);
        this.cerrarModal();
        this.cargarRecursos();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error reactivando el recurso:', error);
        this.actualizandoEstado.set(false);
        this.mensajeExitoso.set(false);
        this.mensaje.set(this.obtenerMensajeError(error, 'No se pudo reactivar el recurso.'));
      },
    });
  }

  private obtenerMensajeError(error: HttpErrorResponse, alternativa: string): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error && typeof error.error === 'object' && !Array.isArray(error.error)) {
      const cuerpo = error.error as Record<string, unknown>;
      for (const clave of ['mensaje', 'message', 'detail', 'error']) {
        const valor = cuerpo[clave];
        if (typeof valor === 'string' && valor.trim()) {
          return valor;
        }
      }

      const mensajes = Object.values(cuerpo).flatMap((valor) => {
        if (typeof valor === 'string' && valor.trim()) {
          return [valor];
        }
        if (Array.isArray(valor)) {
          return valor.filter(
            (elemento): elemento is string => typeof elemento === 'string' && elemento.trim().length > 0
          );
        }
        return [];
      });
      if (mensajes.length > 0) {
        return mensajes.join(' ');
      }
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verificá tu conexión e intentá nuevamente.';
    }

    return alternativa;
  }

  cambiarEstadoRecurso(recurso: Recurso) {
    if (this.estaHabilitado(recurso)) {
      this.recursoService.eliminarById(recurso.id).subscribe({
        next: () => this.cargarRecursos(),
      });
      return;
    }

    this.recursoService.reactivarById(recurso.id).subscribe({
      next: () => this.cargarRecursos(),
    });
  }

  estaHabilitado(recurso: Recurso): boolean {
    return Number(recurso.enabled) === 1;
  }

  editarRecurso(recurso: Recurso) {
    this.recursoEditando.set(recurso);
    this.codigoEditado = recurso.code;
    this.nombreEditado = recurso.name;
    this.descripcionEditada = recurso.description;
    this.cantidadEditada = recurso.quantity;
    this.mensaje.set('');
    this.mensajeExitoso.set(false);
    this.mensajeErrorBajaForzada.set('');
  }

  cerrarConfirmacionReduccion() {
    if (this.actualizandoEdicion()) return;
    this.mostrarConfirmacionReduccion.set(false);
    this.mensajeErrorBajaForzada.set('');
  }

  private esConflictoCantidadReservada(error: HttpErrorResponse): boolean {
    return error.status === 409
      && error.error
      && typeof error.error === 'object'
      && error.error.codigo === 'RECURSO_CANTIDAD_RESERVADA';
  }

  guardarEdicion(forzarReduccion = false) {
    if (this.actualizandoEdicion()) return;

    const recurso = this.recursoEditando();
    const code = normalizarCodigo(this.codigoEditado);
    const name = this.nombreEditado.trim();
    const description = this.descripcionEditada.trim();
    const quantity = this.cantidadEditada;

    if (!recurso || !code || !name || !description || quantity < 0) {
      this.mensajeExitoso.set(false);
      this.mensaje.set('Completá todos los campos para poder guardar.');
      return;
    }

    if (!esCodigoValido(this.codigoEditado)) {
      this.mensajeExitoso.set(false);
      this.mensaje.set('El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.');
      return;
    }

    this.actualizandoEdicion.set(true);
    this.recursoService
      .actualizarRecurso({
        ...recurso,
        code,
        name,
        description,
        quantity,
      }, forzarReduccion)
      .subscribe({
        next: () => {
          this.actualizandoEdicion.set(false);
          this.mostrarConfirmacionReduccion.set(false);
          this.mensajeErrorBajaForzada.set('');
          this.mensajeExitoso.set(true);
          this.mensaje.set('Recurso actualizado correctamente.');
          this.cancelarEdicion();
          this.cargarRecursos();
        },
        error: (error: HttpErrorResponse) => {
          this.actualizandoEdicion.set(false);
          console.error('Error actualizando el recurso:', error);
          if (!forzarReduccion && this.esConflictoCantidadReservada(error)) {
            this.mensaje.set('');
            this.mostrarConfirmacionReduccion.set(true);
            this.mensajeErrorBajaForzada.set('');
            return;
          }

          if (forzarReduccion) {
            this.mensajeErrorBajaForzada.set(
              this.obtenerMensajeError(error, 'No se pudo registrar la baja de unidades.')
            );
            return;
          }

          this.mensajeExitoso.set(false);
          this.mensaje.set(
            this.obtenerMensajeError(error, 'No se pudo actualizar el recurso.')
          );
        },
      });
  }

  cancelarEdicion() {
    this.recursoEditando.set(null);
    this.codigoEditado = '';
    this.nombreEditado = '';
    this.descripcionEditada = '';
    this.cantidadEditada = 0;
  }
}
