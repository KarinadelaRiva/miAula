import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import type { ReservaDetalle } from '../../../models/reserva';
import { ReservaService } from '../../../services/reserva.service';

@Component({
  selector: 'app-reserva-detalle-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reserva-detalle-modal.component.html',
  styleUrls: ['./reserva-detalle-modal.component.css']
})
export class ReservaDetalleModalComponent implements OnInit, OnDestroy {
  @Input({ required: true }) reservaId!: string;
  @Output() cerrar = new EventEmitter<void>();

  private readonly reservaService = inject(ReservaService);
  private detalleRequest?: Subscription;

  detalle = signal<ReservaDetalle | null>(null);
  cargando = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.detalleRequest = this.reservaService.getDetalleReserva(this.reservaId).subscribe({
      next: detalle => {
        this.detalle.set(detalle);
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando el detalle de la reserva:', error);
        this.error.set(error.error?.mensaje ?? 'No se pudo cargar el detalle de la reserva.');
        this.cargando.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.detalleRequest?.unsubscribe();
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
