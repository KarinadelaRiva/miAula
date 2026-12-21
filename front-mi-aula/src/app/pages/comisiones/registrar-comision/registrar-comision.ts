import {
  Component,
  OnInit,
  ChangeDetectorRef,
  HostListener,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  FormsModule,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import {
  CODIGO_PATTERN,
  esCodigoValido,
  normalizarCodigo
} from '../../../shared/codigo';
import { ComisionService } from '../../../services/comision-service/comision-service';
import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { CarreraService } from '../../../services/carrera-service';


interface Materia {
  id: number;
  codigo: string;
  nombre: string;
}

interface Carrera {
  id: string | number;
  nombre: string;
}

interface Usuario {
  id: string | number;
  apellido: string;
  nombre: string;
  email: string;
  roles: string[];
  activo: boolean;
}


@Component({
  selector: 'app-registrar-comision',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule
  ],
  templateUrl: './registrar-comision.html',
  styleUrl: './registrar-comision.css'
})
export class RegistrarComision implements OnInit {

  private fb = inject(FormBuilder);

  asignaturas: Materia[] = [];
  carreras: Carrera[] = [];
  profesores: Usuario[] = [];
  carrerasFiltradas: Carrera[] = [];
  asignaturasFiltradas: Materia[] = [];
  profesoresFiltrados: Usuario[] = [];
  mostrarCarreras = false;
  mostrarAsignaturas = false;
  mostrarProfesores = false;
  textoCarrera = '';
  textoAsignatura = '';
  textoProfesor = '';
  carreraSeleccionada: Carrera | null = null;
  asignaturaSeleccionada: Materia | null = null;
  profesorSeleccionado: Usuario | null = null;

  guardando = false;

  mensajeError = '';
  mensajeExito = '';
  errorCargaMaterias = '';
  errorCargaCarreras = '';

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
    private comisionService: ComisionService,
    private carreraService: CarreraService,
    private usuarioService: UsuarioService
  ) {}

  form = this.fb.group({
    codigo: this.fb.nonNullable.control(
      '',
      [
        Validators.required,
        Validators.pattern(CODIGO_PATTERN)
      ]
    ),
    nombre: this.fb.nonNullable.control(
      '',
      [
        Validators.required,
        Validators.maxLength(50)
      ]
    ),
    cantidad_alumnos: [
      null as number | null,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(100)
      ]
    ],
    asignatura_id: [null as number | null, Validators.required],
    carrera_id: [null as number | null, Validators.required],
    usuario_profesor_id: [null as number | null, Validators.required]
  });

  ngOnInit(): void {
    this.cargarDatos();
  }

  @HostListener('document:click', ['$event'])
  cerrarBuscadoresAlHacerClicFuera(event: MouseEvent): void {
    if (event.target instanceof Element) {
      if (!event.target.closest('.buscador-carrera')) {
        this.mostrarCarreras = false;
      }
      if (!event.target.closest('.buscador-asignatura')) {
        this.mostrarAsignaturas = false;
      }
      if (!event.target.closest('.buscador-profesor')) {
        this.mostrarProfesores = false;
      }
      this.cdr.markForCheck();
    }
  }

  cargarDatos(): void {
    this.comisionService.getCarreras().subscribe({
        next: (data) => {
          this.carreras = data;
          this.carrerasFiltradas = [...data];
          this.errorCargaCarreras = '';
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error(
            'Error cargando carreras:',
            error
          );
          this.errorCargaCarreras =
            'No se pudieron cargar las carreras.';
          this.cdr.markForCheck();
        }
      });

    this.usuarioService.getAll().subscribe({
        next: (data) => {
          this.profesores = data.filter(usuario =>
            usuario.roles?.includes('profesor') &&
            usuario.activo
          );
          this.profesoresFiltrados = [...this.profesores];
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error(
            'Error cargando profesores:',
            error
          );
        }
      });
  }

  onCarreraChange(carreraId: number | null): void {
    this.form.controls.asignatura_id.setValue(null);
    this.form.controls.asignatura_id.markAsDirty();
    this.asignaturas = [];
    this.asignaturasFiltradas = [];
    this.asignaturaSeleccionada = null;
    this.textoAsignatura = '';
    this.errorCargaMaterias = '';

    if (carreraId === null) {
      this.cdr.markForCheck();
      return;
    }

    this.carreraService.obtenerMateriasPorCarrera(carreraId).subscribe({
      next: (data) => {
        if (this.form.controls.carrera_id.value !== carreraId) {
          return;
        }

        this.asignaturas = [...data].sort((a, b) =>
          a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })
        );
        this.asignaturasFiltradas = [...this.asignaturas];
        this.errorCargaMaterias = '';
        this.cdr.markForCheck();
      },
      error: (error) => {
        if (this.form.controls.carrera_id.value !== carreraId) {
          return;
        }

        console.error(
          'Error cargando materias de la carrera:',
          error
        );
        this.errorCargaMaterias =
          'No se pudieron cargar las materias de la carrera.';
        this.cdr.markForCheck();
      }
    });
  }

  buscarCarreras(): void {
    if (this.carreraSeleccionada &&
        this.textoCarrera !== this.carreraSeleccionada.nombre) {
      this.carreraSeleccionada = null;
      this.form.controls.carrera_id.setValue(null);
      this.onCarreraChange(null);
    }

    const texto = this.textoCarrera.trim().toLocaleLowerCase();
    this.carrerasFiltradas = this.carreras
      .filter(carrera => !texto || carrera.nombre.toLocaleLowerCase().includes(texto))
      .slice(0, 8);
    this.mostrarCarreras = this.carrerasFiltradas.length > 0;
  }

  seleccionarCarrera(carrera: Carrera): void {
    this.carreraSeleccionada = carrera;
    this.textoCarrera = carrera.nombre;
    const carreraId = Number(carrera.id);
    this.form.controls.carrera_id.setValue(carreraId);
    this.form.controls.carrera_id.markAsDirty();
    this.form.controls.carrera_id.markAsTouched();
    this.mostrarCarreras = false;
    this.onCarreraChange(carreraId);
  }

  buscarAsignaturas(): void {
    if (!this.form.controls.carrera_id.value) {
      this.asignaturasFiltradas = [];
      this.mostrarAsignaturas = false;
      return;
    }
    if (this.asignaturaSeleccionada &&
        this.textoAsignatura !== this.asignaturaSeleccionada.nombre) {
      this.asignaturaSeleccionada = null;
      this.form.controls.asignatura_id.setValue(null);
    }

    const texto = this.textoAsignatura.trim().toLocaleLowerCase();
    this.asignaturasFiltradas = this.asignaturas
      .filter(asignatura => !texto || asignatura.nombre.toLocaleLowerCase().includes(texto))
      .slice(0, 8);
    this.mostrarAsignaturas = this.asignaturasFiltradas.length > 0;
  }

  seleccionarAsignatura(asignatura: Materia): void {
    this.asignaturaSeleccionada = asignatura;
    this.textoAsignatura = asignatura.nombre;
    this.form.controls.asignatura_id.setValue(asignatura.id);
    this.form.controls.asignatura_id.markAsDirty();
    this.form.controls.asignatura_id.markAsTouched();
    this.mostrarAsignaturas = false;
  }

  buscarProfesores(): void {
    if (this.profesorSeleccionado &&
        this.textoProfesor !== this.obtenerTextoProfesor(this.profesorSeleccionado)) {
      this.profesorSeleccionado = null;
      this.form.controls.usuario_profesor_id.setValue(null);
    }

    const texto = this.textoProfesor.trim().toLocaleLowerCase();
    this.profesoresFiltrados = this.profesores
      .filter(profesor => {
        if (!texto) return true;
        const nombreCompleto = `${profesor.apellido} ${profesor.nombre}`.toLocaleLowerCase();
        return nombreCompleto.includes(texto) ||
          profesor.nombre.toLocaleLowerCase().includes(texto) ||
          profesor.apellido.toLocaleLowerCase().includes(texto) ||
          profesor.email.toLocaleLowerCase().includes(texto);
      })
      .slice(0, 8);
    this.mostrarProfesores = this.profesoresFiltrados.length > 0;
  }

  seleccionarProfesor(profesor: Usuario): void {
    this.profesorSeleccionado = profesor;
    this.textoProfesor = this.obtenerTextoProfesor(profesor);
    this.form.controls.usuario_profesor_id.setValue(Number(profesor.id));
    this.form.controls.usuario_profesor_id.markAsDirty();
    this.form.controls.usuario_profesor_id.markAsTouched();
    this.mostrarProfesores = false;
  }

  private obtenerTextoProfesor(profesor: Usuario): string {
    return `${profesor.apellido}, ${profesor.nombre} - ${profesor.email}`;
  }


  guardarComision(): void {

    this.mensajeError = '';
    this.mensajeExito = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      if (this.form.controls.codigo.invalid) {
        this.mensajeError =
          'El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.';
      } else if (this.form.controls.nombre.invalid) {
        this.mensajeError =
          'Ingresá el nombre de la comisión.';
      } else if (this.form.controls.cantidad_alumnos.invalid) {
        this.mensajeError =
          'Ingresá una cantidad de alumnos entre 1 y 100.';
      } else if (this.form.controls.carrera_id.invalid) {
        this.mensajeError =
          'Seleccioná una carrera.';
      } else if (this.form.controls.asignatura_id.invalid) {
        this.mensajeError =
          'Seleccioná una asignatura.';
      } else if (this.form.controls.usuario_profesor_id.invalid) {
        this.mensajeError =
          'Seleccioná un profesor.';
      }

      return;
    }

    const values = this.form.getRawValue();
    const codigoValue = values.codigo ?? '';
    const nombreValue = values.nombre ?? '';
    const cantidadAlumnos = values.cantidad_alumnos;
    const materiaId = values.asignatura_id;
    const carreraId = values.carrera_id;
    const profesorId = values.usuario_profesor_id;

    if (
      !codigoValue ||
      !nombreValue ||
      cantidadAlumnos === null ||
      materiaId === null ||
      carreraId === null ||
      profesorId === null
    ) {
      this.form.markAllAsTouched();
      return;
    }

    const codigo = normalizarCodigo(codigoValue);

    if (!esCodigoValido(codigoValue)) {
      this.mensajeError =
        'El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.';

      return;
    }


    this.guardando = true;


    const nuevaComision = {
      codigo,
      nombre: nombreValue.trim(),
      cantidadEstudiantes: Number(cantidadAlumnos),
      materiaId: Number(materiaId),
      carreraId: Number(carreraId),
      profesorId: Number(profesorId)
    };

    this.comisionService.crear(nuevaComision).subscribe({

      next: (respuesta) => {

        console.log(
          'Comisión registrada correctamente:',
          respuesta
        );

        this.mensajeExito = '¡Comisión registrada correctamente!';
        this.form.reset({
          codigo: '',
          nombre: '',
          cantidad_alumnos: null,
          asignatura_id: null,
          carrera_id: null,
          usuario_profesor_id: null
        });
        this.asignaturas = [];
        this.asignaturasFiltradas = [];
        this.carrerasFiltradas = [...this.carreras];
        this.profesoresFiltrados = [...this.profesores];
        this.carreraSeleccionada = null;
        this.asignaturaSeleccionada = null;
        this.profesorSeleccionado = null;
        this.textoCarrera = '';
        this.textoAsignatura = '';
        this.textoProfesor = '';
        this.mostrarCarreras = false;
        this.mostrarAsignaturas = false;
        this.mostrarProfesores = false;
        this.errorCargaMaterias = '';

        this.cdr.detectChanges();

        setTimeout(() => {
          this.guardando = false;
          this.router.navigate([
            '/gestion-comisiones/administrar-comisiones'
          ]);
        }, 2000);
      },


      error: (error) => {

        console.error(
          'Error registrando comisión:',
          error
        );

        this.guardando = false;

        this.mensajeError = this.obtenerMensajeError(error);

        this.cdr.detectChanges();
      }

    });
  }

  private obtenerMensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body: unknown = error.error;

      if (typeof body === 'string' && body.trim()) {
        return body;
      }

      if (body && typeof body === 'object') {
        const mensajes = Object.values(body).filter(
          (valor): valor is string => typeof valor === 'string'
        );

        if (mensajes.length > 0) {
          return mensajes[0];
        }
      }
    }

    return 'No se pudo registrar la comisión.';
  }


  cancelar(): void {

    this.router.navigate([
      '/gestion-comisiones/administrar-comisiones'
    ]);
  }
}
