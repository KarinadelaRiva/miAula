import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { esCodigoValido, normalizarCodigo } from '../../../shared/codigo';
import { Carrera, ComisionService } from '../../../services/comision-service/comision-service';

import {
  MateriaCreateDTO,
  MateriaService
} from '../../../services/materia-service/materia-service';


@Component({
  selector: 'app-registrar-materia',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: 'registrar-materias.html',
  styleUrls: ['registrar-materias.css']
})
export class RegistrarMateria implements OnInit {

  // ============================================================
  // FORMULARIO
  // ============================================================

  codigo: string = '';
  nombre: string = '';
  carreraId: number | null = null;
  carreras: Carrera[] = [];
  carrerasFiltradas: Carrera[] = [];
  carreraTexto = '';
  carreraSeleccionada: Carrera | null = null;
  mostrarOpcionesCarreras = false;
  cargandoCarreras = false;
  errorCargaCarreras = '';

  guardando: boolean = false;


  // ============================================================
  // MENSAJES
  // ============================================================

  mensajeExito: string = '';
  mensajeError: string = '';


  constructor(
    private materiaService: MateriaService,
    private comisionService: ComisionService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarCarreras();
  }

  @HostListener('document:click', ['$event'])
  cerrarBuscadorAlHacerClicFuera(event: MouseEvent): void {
    if (
      event.target instanceof Element &&
      !event.target.closest('.buscador-carrera')
    ) {
      this.mostrarOpcionesCarreras = false;
      this.cdr.markForCheck();
    }
  }

  private cargarCarreras(): void {
    this.cargandoCarreras = true;
    this.comisionService.getCarreras().subscribe({
      next: carreras => {
        this.carreras = [...carreras].sort((a, b) =>
          a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })
        );
        this.carrerasFiltradas = [...this.carreras];
        this.cargandoCarreras = false;
        this.errorCargaCarreras = '';
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('Error cargando carreras para asignar la materia:', error);
        this.cargandoCarreras = false;
        this.errorCargaCarreras = 'No se pudieron cargar las carreras.';
        this.cdr.markForCheck();
      }
    });
  }

  buscarCarreras(): void {
    if (
      this.carreraSeleccionada &&
      this.carreraTexto !== this.carreraSeleccionada.nombre
    ) {
      this.carreraSeleccionada = null;
      this.carreraId = null;
    }

    const texto = this.carreraTexto.trim().toLocaleLowerCase();
    this.carrerasFiltradas = this.carreras
      .filter(carrera =>
        !texto ||
        carrera.nombre.toLocaleLowerCase().includes(texto)
      )
      .slice(0, 8);
    this.mostrarOpcionesCarreras = this.carrerasFiltradas.length > 0;
    this.cdr.markForCheck();
  }

  seleccionarCarrera(carrera: Carrera): void {
    this.carreraSeleccionada = carrera;
    this.carreraTexto = carrera.nombre;
    this.carreraId = Number(carrera.id);
    this.mostrarOpcionesCarreras = false;
    this.cdr.markForCheck();
  }

  quitarCarrera(): void {
    this.carreraSeleccionada = null;
    this.carreraTexto = '';
    this.carreraId = null;
    this.carrerasFiltradas = [...this.carreras];
    this.mostrarOpcionesCarreras = false;
    this.cdr.markForCheck();
  }


  // ============================================================
  // REGISTRAR
  // ============================================================

  registrarMateria(): void {

    this.mensajeExito = '';
    this.mensajeError = '';


    if (!this.codigo) {

      this.mensajeError =
        'Ingresá el código de la materia.';

      return;
    }


    if (!esCodigoValido(this.codigo)) {

      this.mensajeError =
        'El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.';

      return;
    }


    if (!this.nombre.trim()) {

      this.mensajeError =
        'Ingresá el nombre de la materia.';

      return;
    }


    if (
      this.nombre
        .trim()
        .length > 50
    ) {

      this.mensajeError =
        'El nombre no puede superar los 50 caracteres.';

      return;
    }


    const dto: MateriaCreateDTO = {

      codigo: normalizarCodigo(this.codigo),

      nombre: this.nombre.trim(),
      carreraId: this.carreraId
    };


    this.guardando = true;


    this.materiaService
      .crear(dto)
      .subscribe({

        next: () => {
          this.mensajeExito = 'Materia registrada correctamente.';
          this.cdr.detectChanges();

          setTimeout(() => {
            this.guardando = false;

            this.router.navigate([
              '/gestion-materia/administrar-materias'
            ]);
          }, 2000);
        },


        error: (
          error: HttpErrorResponse
        ) => {

          console.error(
            'Error registrando materia:',
            error
          );

          this.guardando = false;

          this.mensajeError =
            this.obtenerMensajeError(
              error
            );

          this.cdr.detectChanges();
        }

      });
  }


  // ============================================================
  // LIMPIAR
  // ============================================================

  limpiarFormulario(): void {

    this.codigo = '';
    this.nombre = '';
    this.carreraId = null;
    this.carreraSeleccionada = null;
    this.carreraTexto = '';
    this.carrerasFiltradas = [...this.carreras];
    this.mostrarOpcionesCarreras = false;
  }


  // ============================================================
  // CANCELAR
  // ============================================================

  cancelar(): void {

    this.router.navigate([
      '/gestion-materia/administrar-materias'
    ]);
  }


  // ============================================================
  // ERRORES
  // ============================================================

  private obtenerMensajeError(
    error: HttpErrorResponse
  ): string {

    if (
      typeof error.error === 'string' &&
      error.error.trim().length > 0
    ) {

      return error.error;
    }


    if (
      error.error &&
      (error.error.mensaje || error.error.message)
    ) {

      return error.error.mensaje || error.error.message;
    }


    if (error.status === 409) {

      return 'Ya existe una materia con esos datos.';
    }


    if (error.status === 400) {

      return 'Los datos ingresados no son válidos.';
    }


    if (error.status === 0) {

      return 'No se pudo conectar con el servidor.';
    }


    return 'Ocurrió un error al registrar la materia.';
  }
}
