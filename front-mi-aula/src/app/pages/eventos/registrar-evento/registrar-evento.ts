import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  OnInit,
  inject
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';

import {
  EventoCreateDTO,
  EventoService
} from '../../../services/evento-service/evento-service';

import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { Usuario } from '../../../models/usuario';
import {
  CODIGO_PATTERN,
  esCodigoValido,
  normalizarCodigo
} from '../../../shared/codigo';


@Component({
  selector: 'app-registrar-evento',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './registrar-evento.html',
  styleUrls: ['./registrar-evento.css']
})
export class RegistrarEvento implements OnInit {

  private fb = inject(FormBuilder);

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
        Validators.minLength(2),
        Validators.maxLength(50)
      ]
    ),
    organizador: this.fb.nonNullable.control(
      '',
      Validators.required
    ),
    descripcion: this.fb.nonNullable.control(
      '',
      Validators.maxLength(500)
    ),
    participantesMaximos: [
      null as number | null,
      [
        Validators.required,
        Validators.min(1)
      ]
    ]
  });


  // ============================================================
  // ORGANIZADOR
  // ============================================================

  usuarios: Usuario[] = [];

  usuariosFiltrados: Usuario[] = [];

  organizadorSeleccionado: Usuario | null = null;

  mostrarOpciones: boolean = false;


  // ============================================================
  // ESTADOS
  // ============================================================

  cargandoUsuarios: boolean = true;

  guardando: boolean = false;

  mensajeExito: string = '';

  mensajeError: string = '';


  constructor(
    private eventoService: EventoService,
    private usuarioService: UsuarioService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}


  // ============================================================
  // INICIO
  // ============================================================

  ngOnInit(): void {

    this.cargarUsuarios();
  }


  @HostListener('document:click', ['$event'])
  cerrarBuscadorAlHacerClicFuera(event: MouseEvent): void {
    if (
      event.target instanceof Element &&
      !event.target.closest('.buscador-organizador')
    ) {
      this.mostrarOpciones = false;
      this.usuariosFiltrados = [];
      this.cdr.detectChanges();
    }
  }


  // ============================================================
  // CARGAR USUARIOS DEL SISTEMA
  // ============================================================

  cargarUsuarios(): void {

    this.cargandoUsuarios = true;

    this.mensajeError = '';


    this.usuarioService
      .getActivos()
      .subscribe({

        next: (usuarios) => {

          this.usuarios = usuarios;

          this.cargandoUsuarios = false;

          this.cdr.detectChanges();
        },


        error: (error: HttpErrorResponse) => {

          console.error(
            'Error obteniendo usuarios:',
            error
          );

          this.usuarios = [];

          this.cargandoUsuarios = false;

          this.mensajeError =
            'No se pudieron cargar los usuarios del sistema.';

          this.cdr.detectChanges();
        }

      });
  }


  // ============================================================
  // BUSCAR ORGANIZADOR
  // ============================================================

  buscarOrganizadores(): void {

    const textoOrganizador =
      this.form.controls.organizador.value;

    const texto =
      textoOrganizador
        .trim()
        .toLowerCase();


    // Si el administrador empieza a modificar
    // el texto después de seleccionar un usuario,
    // quitamos la selección anterior.
    if (
      this.organizadorSeleccionado &&
      textoOrganizador !==
        this.obtenerTextoUsuario(
          this.organizadorSeleccionado
        )
    ) {

      this.organizadorSeleccionado = null;
    }


    if (!texto) {
      this.usuariosFiltrados = this.usuarios
        .filter(usuario => usuario.activo !== false)
        .slice(0, 8);
      this.mostrarOpciones = this.usuariosFiltrados.length > 0;
      return;
    }


    this.usuariosFiltrados =
      this.usuarios
        .filter(usuario => {

          const nombre =
            usuario.nombre
              ?.toLowerCase() ?? '';

          const apellido =
            usuario.apellido
              ?.toLowerCase() ?? '';

          const email =
            usuario.email
              ?.toLowerCase() ?? '';

          const nombreCompleto =
            `${nombre} ${apellido}`;


          return (
            nombre.includes(texto) ||
            apellido.includes(texto) ||
            nombreCompleto.includes(texto) ||
            email.includes(texto)
          );

        })
        .slice(0, 8);


    this.mostrarOpciones =
      this.usuariosFiltrados.length > 0;
  }


  // ============================================================
  // SELECCIONAR ORGANIZADOR
  // ============================================================

  seleccionarOrganizador(
    usuario: Usuario
  ): void {

    this.organizadorSeleccionado =
      usuario;

    this.form.controls.organizador.setValue(
      this.obtenerTextoUsuario(usuario)
    );
    this.form.controls.organizador.markAsDirty();
    this.form.controls.organizador.markAsTouched();

    this.usuariosFiltrados = [];

    this.mostrarOpciones = false;
  }


  // ============================================================
  // QUITAR ORGANIZADOR
  // ============================================================

  quitarOrganizador(marcarTocado: boolean = true): void {

    this.organizadorSeleccionado = null;

    this.form.controls.organizador.setValue('');

    if (marcarTocado) {
      this.form.controls.organizador.markAsDirty();
      this.form.controls.organizador.markAsTouched();
    }

    this.usuariosFiltrados = [];

    this.mostrarOpciones = false;
  }


  // ============================================================
  // MOSTRAR TEXTO DEL USUARIO
  // ============================================================

  private obtenerTextoUsuario(
    usuario: Usuario
  ): string {

    return (
      `${usuario.nombre} ${usuario.apellido} - ${usuario.email}`
    );
  }


  // ============================================================
  // REGISTRAR EVENTO
  // ============================================================

  registrarEvento(): void {

    this.mensajeExito = '';

    this.mensajeError = '';

    this.form.markAllAsTouched();

    const valor = this.form.getRawValue();

    // ==========================================================
    // VALIDAR ORGANIZADOR
    // ==========================================================

    if (
      this.organizadorSeleccionado === null ||
      this.organizadorSeleccionado.id === null ||
      this.organizadorSeleccionado.id === undefined
    ) {

      this.mensajeError =
        'Seleccioná un organizador para el evento.';

      return;
    }


    // ==========================================================
    // VALIDAR CÓDIGO
    // ==========================================================

    const codigoLimpio = normalizarCodigo(valor.codigo);


    if (!valor.codigo) {

      this.mensajeError =
        'Ingresá el código del evento.';

      return;
    }


    if (!esCodigoValido(valor.codigo)) {

      this.mensajeError =
        'El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.';

      return;
    }


    // ==========================================================
    // VALIDAR NOMBRE
    // ==========================================================

    const nombreLimpio =
      valor.nombre.trim();


    if (!nombreLimpio) {

      this.mensajeError =
        'Ingresá el nombre del evento.';

      return;
    }

    if (nombreLimpio.length < 2) {

      this.mensajeError =
        'El nombre debe tener al menos 2 caracteres.';

      return;
    }

    if (nombreLimpio.length > 50) {

      this.mensajeError =
        'El nombre no puede superar los 50 caracteres.';

      return;
    }


    // ==========================================================
    // VALIDAR DESCRIPCIÓN
    // ==========================================================

    const descripcionLimpia =
      valor.descripcion.trim();


    if (descripcionLimpia.length > 500) {

      this.mensajeError =
        'La descripción no puede superar los 500 caracteres.';

      return;
    }


    // ==========================================================
    // VALIDAR PARTICIPANTES
    // ==========================================================

    if (
      valor.participantesMaximos === null ||
      valor.participantesMaximos <= 0
    ) {

      this.mensajeError =
        'La cantidad máxima de participantes debe ser mayor a 0.';

      return;
    }


    // ==========================================================
    // CREAR DTO
    // ==========================================================

    const nuevoEvento: EventoCreateDTO = {

      codigo:
        codigoLimpio,

      nombre:
        nombreLimpio,

      descripcion:
        descripcionLimpia.length > 0
          ? descripcionLimpia
          : null,

      participantesMaximos:
        Number(
          valor.participantesMaximos
        ),

      organizadorId:
        Number(
          this.organizadorSeleccionado.id
        )
    };


    // ==========================================================
    // ENVIAR AL BACKEND
    // ==========================================================

    this.guardando = true;


    this.eventoService
      .crear(nuevoEvento)
      .subscribe({

        next: () => {
          this.mensajeExito = 'Evento registrado correctamente.';
          this.cdr.detectChanges();

          document.getElementById('mensaje-exito-evento')
            ?.scrollIntoView({ block: 'nearest' });


          setTimeout(() => {
            this.guardando = false;

            this.router.navigate(['/gestion-evento']);
          }, 2000);
        },


        error: (
          error: HttpErrorResponse
        ) => {

          console.error(
            'Error registrando evento:',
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
  // LIMPIAR FORMULARIO
  // ============================================================

  limpiarFormulario(): void {

    this.form.reset({
      codigo: '',
      nombre: '',
      organizador: '',
      descripcion: '',
      participantesMaximos: null
    });

    this.quitarOrganizador(false);
  }


  // ============================================================
  // CANCELAR
  // ============================================================

  cancelar(): void {

    this.router.navigate(
      ['/gestion-evento']
    );
  }


  // ============================================================
  // MENSAJE DE ERROR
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
      error.error.message
    ) {

      return error.error.message;
    }


    if (error.status === 409) {

      return 'Ya existe un evento con ese código.';
    }


    if (error.status === 403) {

      return 'No tenés permisos para registrar eventos.';
    }


    if (error.status === 400) {

      return 'Los datos ingresados no son válidos.';
    }


    if (error.status === 0) {

      return 'No se pudo conectar con el servidor.';
    }


    return 'Ocurrió un error al registrar el evento.';
  }
}
