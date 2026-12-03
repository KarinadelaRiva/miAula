import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Comision, ComisionService } from '../../../services/comision-service/comision-service';

@Component({
  selector: 'app-mis-comisiones',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './mis-comisiones.html',
  styleUrl: './mis-comisiones.css'
})
export class MisComisiones implements OnInit {
  comisiones: Comision[] = [];
  comisionesFiltradas: Comision[] = [];
  comisionesPaginadas: Comision[] = [];

  busqueda = '';
  paginaActual = 1;
  readonly limite = 8;
  mensaje = '';

  constructor(
    private cdr: ChangeDetectorRef,
    private comisionService: ComisionService
  ) {}

  ngOnInit(): void {
    this.comisionService.getMisComisiones().subscribe({
      next: (data) => {
        this.comisiones = data;
        this.buscar();
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error cargando las comisiones del profesor:', error);
        this.comisiones = [];
        this.comisionesFiltradas = [];
        this.comisionesPaginadas = [];
        this.paginaActual = 1;
        this.mensaje = 'No se pudieron cargar tus comisiones.';
        this.cdr.markForCheck();
      }
    });
  }

  buscar(): void {
    const texto = this.busqueda.toLowerCase().trim();

    this.comisionesFiltradas = texto
      ? this.comisiones.filter(comision =>
          comision.nombre.toLowerCase().includes(texto) ||
          comision.materiaNombre.toLowerCase().includes(texto) ||
          comision.carreraNombre.toLowerCase().includes(texto) ||
          comision.profesorNombre.toLowerCase().includes(texto)
        )
      : [...this.comisiones];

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
}
