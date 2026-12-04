import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Reserva } from '../../../models/reserva';
import { ReservaService } from '../../../services/reserva.service';

interface ReservaProgramada {
  id: string;
  dia: string;
  fecha_inicio: string;
  fecha_fin: string;
  hora_inicio: string;
  hora_fin: string;
  comision: string;
  espacio: string;
  profesor: string;
  asignatura: string;
}

@Component({
  selector: 'app-mis-reservas',
  standalone: true,
  imports: [CommonModule, RouterLink],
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
  totalPaginas = computed(() => Math.ceil(this.reservasFiltradas().length / this.limite));
  reservasFiltradas = computed(() => {
    const termino = this.filtroBusqueda().trim().toLocaleLowerCase();
    return this.reservas().filter(reserva =>
      `${reserva.asignatura} ${reserva.comision} ${reserva.espacio} ${reserva.profesor} ${reserva.dia}`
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
    return {
      id: reserva.id,
      dia: reserva.dia,
      fecha_inicio: reserva.fecha_inicio,
      fecha_fin: reserva.fecha_fin,
      hora_inicio: reserva.hora_inicio,
      hora_fin: reserva.hora_fin,
      comision: reserva.comision_nombre || 'Sin comisión',
      espacio: reserva.espacio_nombre || 'Sin espacio',
      profesor: reserva.profesor_nombre || 'Sin profesor',
      asignatura: reserva.materia_nombre || 'Sin asignatura'
    };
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
