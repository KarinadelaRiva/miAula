import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Evento, EventoService } from '../../../services/evento-service/evento-service';

@Component({
  selector: 'app-mis-eventos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './mis-eventos.html',
  styleUrl: './mis-eventos.css'
})
export class MisEventos implements OnInit {
  eventos: Evento[] = [];
  eventosFiltrados: Evento[] = [];
  eventosPaginados: Evento[] = [];
  textoBusqueda = '';
  paginaActual = 1;
  readonly limite = 8;
  cargando = true;
  mensajeError = '';

  constructor(
    private readonly eventoService: EventoService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarMisEventos();
  }

  aplicarFiltros(): void {
    const texto = this.textoBusqueda.trim().toLowerCase();

    this.eventosFiltrados = this.eventos.filter(evento => {
      const organizador = `${evento.organizadorNombre} ${evento.organizadorApellido}`
        .trim()
        .toLowerCase();

      return !texto ||
        evento.codigo.toLowerCase().includes(texto) ||
        evento.nombre.toLowerCase().includes(texto) ||
        (evento.descripcion ?? '').toLowerCase().includes(texto) ||
        organizador.includes(texto) ||
        evento.organizadorEmail.toLowerCase().includes(texto);
    });
    this.paginaActual = 1;
    this.actualizarEventosPaginados();
  }

  get totalPaginas(): number {
    return Math.ceil(this.eventosFiltrados.length / this.limite);
  }

  siguientePagina(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual += 1;
      this.actualizarEventosPaginados();
    }
  }

  anteriorPagina(): void {
    if (this.paginaActual > 1) {
      this.paginaActual -= 1;
      this.actualizarEventosPaginados();
    }
  }

  private actualizarEventosPaginados(): void {
    const inicio = (this.paginaActual - 1) * this.limite;
    this.eventosPaginados = this.eventosFiltrados.slice(
      inicio,
      inicio + this.limite
    );
  }

  private cargarMisEventos(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.eventoService.obtenerMisEventos().subscribe({
      next: eventos => {
        this.eventos = eventos;
        this.aplicarFiltros();
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando los eventos del profesor:', error);
        this.eventos = [];
        this.eventosFiltrados = [];
        this.eventosPaginados = [];
        this.paginaActual = 1;
        this.mensajeError = 'No se pudieron cargar tus eventos.';
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }
}
