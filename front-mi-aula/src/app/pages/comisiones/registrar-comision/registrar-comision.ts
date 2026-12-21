import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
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
    ReactiveFormsModule
  ],
  templateUrl: './registrar-comision.html',
  styleUrl: './registrar-comision.css'
})
export class RegistrarComision implements OnInit {

  private fb = inject(FormBuilder);

  asignaturas: Materia[] = [];
  carreras: Carrera[] = [];
  profesores: Usuario[] = [];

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

  cargarDatos(): void {
    this.comisionService.getCarreras().subscribe({
        next: (data) => {
          this.carreras = data;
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
