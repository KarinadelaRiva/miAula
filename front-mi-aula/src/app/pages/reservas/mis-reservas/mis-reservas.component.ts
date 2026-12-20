import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Reserva } from '../../../models/reserva';
import { ReservaService } from '../../../services/reserva.service';
import { ReservaDetalleModalComponent } from '../reserva-detalle-modal/reserva-detalle-modal.component';

interface ReservaProgramada {
  id: string;
  dia: string;
  fecha_inicio: string;
  fecha_fin: string;
  hora_inicio: string;
  hora_fin: string;
  comision: string;
  espacio: string;
  asignatura: string;
  modificable: boolean;
}

@Component({
  selector: 'app-mis-reservas',
  standalone: true,
  imports: [CommonModule, RouterLink, ReservaDetalleModalComponent],
  templateUrl: './mis-reservas.component.html',
  styleUrls: ['./mis-reservas.component.css']
})
export class MisReservasComponent implements OnInit {
  private readonly reservaService = inject(ReservaService);

  reservas = signal<ReservaProgramada[]>([]);
  filtroBusqueda = signal('');
  paginaActual = signal(1);
  readonly limite = 8;
  cargando = signal(false);
  error = signal('');
  mensaje = signal('');
  finalizando = signal(false);
  reservaSeleccionada = signal<ReservaProgramada | null>(null);
  reservaDetalleId = signal<string | null>(null);
  totalPaginas = computed(() => Math.ceil(this.reservasFiltradas().length / this.limite));
  reservasFiltradas = computed(() => {
    const termino = this.filtroBusqueda().trim().toLocaleLowerCase();
    return this.reservas().filter(reserva =>
      `${reserva.asignatura} ${reserva.comision} ${reserva.espacio} ${reserva.dia}`
        .toLocaleLowerCase()
        .includes(termino)
    );
  });
  reservasPaginadas = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.limite;
    return this.reservasFiltradas().slice(inicio, inicio + this.limite);
  });

  ngOnInit(): void {
    this.cargarReservas();
  }

  private cargarReservas(): void {
    this.cargando.set(true);
    this.error.set('');
    this.mensaje.set('');

    this.reservaService.getMisReservasActivas().subscribe({
      next: reservas => {
        this.reservas.set(
          reservas
            .map(reserva => this.aReservaProgramada(reserva))
            .sort((a, b) =>
              `${a.fecha_inicio}T${a.hora_inicio}`.localeCompare(`${b.fecha_inicio}T${b.hora_inicio}`)
            )
        );
        this.paginaActual.set(1);
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando las reservas del profesor:', error);
        this.error.set(error.error?.mensaje ?? 'No se pudieron cargar tus reservas.');
        this.cargando.set(false);
      }
    });
  }

  private aReservaProgramada(reserva: Reserva): ReservaProgramada {
    const hoy = new Date();
    const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    return {
      id: reserva.id,
      dia: reserva.dia,
      fecha_inicio: reserva.fecha_inicio,
      fecha_fin: reserva.fecha_fin,
      hora_inicio: reserva.hora_inicio,
      hora_fin: reserva.hora_fin,
      comision: reserva.evento_nombre ? 'Evento' : reserva.comision_nombre || 'Sin comisión',
      espacio: reserva.espacio_nombre || 'Sin espacio',
      asignatura: reserva.evento_nombre || reserva.materia_nombre || 'Sin asignatura',
      modificable: (reserva.evento_id != null || reserva.comision_id != null)
        && reserva.fecha_fin >= fechaHoy
    };
  }

  abrirConfirmacion(reserva: ReservaProgramada): void {
    this.error.set('');
    this.reservaSeleccionada.set(reserva);
  }

  verDetalles(reserva: ReservaProgramada): void {
    this.reservaDetalleId.set(reserva.id);
  }

  cerrarDetalle(): void {
    this.reservaDetalleId.set(null);
  }

  cerrarConfirmacion(): void {
    if (!this.finalizando()) {
      this.reservaSeleccionada.set(null);
    }
  }

  finalizarReserva(): void {
    const reserva = this.reservaSeleccionada();
    if (!reserva || this.finalizando()) return;

    this.finalizando.set(true);
    this.error.set('');
    this.reservaService.eliminarMiReserva(reserva.id).subscribe({
      next: () => {
        this.reservas.update(reservas => reservas.filter(item => item.id !== reserva.id));
        this.reservaSeleccionada.set(null);
        this.finalizando.set(false);
        this.mensaje.set('La reserva se finalizó correctamente.');
        this.paginaActual.set(1);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error finalizando la reserva propia:', error);
        this.error.set(error.error?.mensaje ?? 'No se pudo finalizar la reserva.');
        this.finalizando.set(false);
      }
    });
  }

  aplicarFiltro(termino: string): void {
    this.filtroBusqueda.set(termino);
    this.paginaActual.set(1);
  }

  siguientePagina(): void {
    if (this.paginaActual() < this.totalPaginas()) {
      this.paginaActual.update(pagina => pagina + 1);
    }
  }

  anteriorPagina(): void {
    if (this.paginaActual() > 1) {
      this.paginaActual.update(pagina => pagina - 1);
    }
  }

  formatFecha(fecha: string): string {
    return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  formatHora(hora: string): string {
    return hora.slice(0, 5);
  }
}
