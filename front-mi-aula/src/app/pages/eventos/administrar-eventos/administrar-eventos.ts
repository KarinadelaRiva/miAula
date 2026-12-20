import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  Evento,
  EventoService,
  EventoUpdateDTO
} from '../../../services/evento-service/evento-service';

import {
  UsuarioService
} from '../../../services/usuario-service/usuario-service';

import {
  Usuario
} from '../../../models/usuario';
import { esCodigoValido, normalizarCodigo } from '../../../shared/codigo';
import { PermisoService } from '../../../services/permiso-service';


@Component({
  selector: 'app-administrar-eventos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './administrar-eventos.html',
  styleUrls: ['./administrar-eventos.css']
})
export class AdministrarEventos implements OnInit {
  readonly permisoService = inject(PermisoService);

  // ============================================================
  // EVENTOS
  // ============================================================

  eventos: Evento[] = [];
  eventosFiltrados: Evento[] = [];
  eventosPaginados: Evento[] = [];

  cargando: boolean = true;
  paginaActual = 1;
  readonly limite = 8;


  // ============================================================
  // FILTROS
  // ============================================================

  textoBusqueda: string = '';
  filtroEstado: string = 'activos';


  // ============================================================
  // EDICIÓN
  // ============================================================

  eventoEditando: Evento | null = null;

  editCodigo: string = '';
  editNombre: string = '';
  editDescripcion: string = '';

  editParticipantesMaximos: number | null = null;
  advertenciaCapacidadVisible = false;
  mensajeErrorCapacidad = '';


  // ============================================================
  // ORGANIZADOR
  // ============================================================

  usuarios: Usuario[] = [];
  usuariosFiltrados: Usuario[] = [];

  textoOrganizador: string = '';

  organizadorSeleccionado: Usuario | null = null;

  organizadorId: number | null = null;

  mostrarOpcionesOrganizador: boolean = false;


  // ============================================================
  // MODAL
  // ============================================================

  modalVisible: boolean = false;

  accionModal:
    'activar' |
    'deshabilitar' |
    null = null;

  eventoSeleccionado: Evento | null = null;

  procesandoEstado: boolean = false;


  // ============================================================
  // MENSAJES
  // ============================================================

  mensajeExito: string = '';
  mensajeError: string = '';

  guardando: boolean = false;


  constructor(
    private eventoService: EventoService,
    private usuarioService: UsuarioService,
    private cdr: ChangeDetectorRef
  ) {}


  // ============================================================
  // INICIO
  // ============================================================

  ngOnInit(): void {
    this.cargarEventos();
    this.cargarUsuarios();
  }


  // ============================================================
  // TODOS LOS EVENTOS
  // ADMIN
  // ============================================================

  cargarEventos(): void {

    this.cargando =
      true;

    this.mensajeError =
      '';


    this.eventoService
      .obtenerTodos()
      .subscribe({

        next: (eventos) => {

          this.eventos =
            eventos;

          this.aplicarFiltros();

          this.cargando =
            false;

          this.cdr.detectChanges();
        },


        error: (
          error: HttpErrorResponse
        ) => {

          console.error(
            'Error cargando eventos:',
            error
          );

          this.eventos =
            [];

          this.eventosFiltrados =
            [];

          this.eventosPaginados =
            [];

          this.paginaActual =
            1;

          this.cargando =
            false;

          this.mensajeError =
            'No se pudieron cargar los eventos.';

          this.cdr.detectChanges();
        }

      });
  }


  // ============================================================
  // USUARIOS ACTIVOS
  // ADMIN
  // ============================================================

  cargarUsuarios(): void {

    this.usuarioService
      .getActivos()
      .subscribe({

        next: (usuarios) => {

          this.usuarios = usuarios;

          this.cdr.detectChanges();
        },


        error: (
          error: HttpErrorResponse
        ) => {

          console.error(
            'Error cargando usuarios:',
            error
          );

          this.usuarios =
            [];

          this.cdr.detectChanges();
        }

      });
  }


  // ============================================================
  // FILTROS
  // ============================================================

  aplicarFiltros(): void {
    const texto = this.textoBusqueda.trim().toLowerCase();

    this.eventosFiltrados = this.eventos.filter(evento => {
      const organizador =
        `${evento.organizadorNombre ?? ''} ${evento.organizadorApellido ?? ''}`
          .trim()
          .toLowerCase();

      const coincideTexto =
        !texto ||
        evento.codigo.toLowerCase().includes(texto) ||
        evento.nombre.toLowerCase().includes(texto) ||
        (evento.descripcion ?? '').toLowerCase().includes(texto) ||
        organizador.includes(texto) ||
        (evento.organizadorEmail ?? '').toLowerCase().includes(texto);

      const coincideEstado =
        this.filtroEstado === 'todos' ||
        (this.filtroEstado === 'activos' && evento.activo) ||
        (this.filtroEstado === 'inactivos' && !evento.activo);

      return coincideTexto && coincideEstado;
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


  // ============================================================
  // EDITAR
  // ADMIN
  // ============================================================

  editarEvento(
    evento: Evento
  ): void {

    this.mensajeExito =
      '';

    this.mensajeError =
      '';
    this.advertenciaCapacidadVisible = false;
    this.mensajeErrorCapacidad = '';

    this.eventoEditando =
      evento;

    this.editCodigo =
      evento.codigo;

    this.editNombre =
      evento.nombre;

    this.editDescripcion =
      evento.descripcion ?? '';

    this.editParticipantesMaximos =
      evento.participantesMaximos;

    this.organizadorId =
      evento.organizadorId;


    const usuario =
      this.usuarios.find(
        usuario =>
          usuario.id ===
          evento.organizadorId
      );


    if (usuario) {

      this.organizadorSeleccionado =
        usuario;

      this.textoOrganizador =
        this.obtenerTextoUsuario(
          usuario
        );

    } else {

      this.organizadorSeleccionado =
        null;

      this.textoOrganizador =
        `${evento.organizadorNombre ?? ''} ${evento.organizadorApellido ?? ''} - ${evento.organizadorEmail ?? ''}`
          .trim();
    }


    this.usuariosFiltrados =
      [];

    this.mostrarOpcionesOrganizador =
      false;
  }


  // ============================================================
  // CANCELAR EDICIÓN
  // ============================================================

  cancelarEdicion(): void {
    if (this.guardando) {
      return;
    }

    this.eventoEditando =
      null;
    this.advertenciaCapacidadVisible = false;
    this.mensajeErrorCapacidad = '';

    this.editCodigo =
      '';

    this.editNombre =
      '';

    this.editDescripcion =
      '';

    this.editParticipantesMaximos =
      null;

    this.organizadorId =
      null;

    this.organizadorSeleccionado =
      null;

    this.textoOrganizador =
      '';

    this.usuariosFiltrados =
      [];

    this.mostrarOpcionesOrganizador =
      false;

    this.mensajeError =
      '';
  }

  cerrarAdvertenciaCapacidad(): void {
    if (this.guardando) {
      return;
    }
    this.advertenciaCapacidadVisible = false;
    this.mensajeErrorCapacidad = '';
  }

  private esConflictoCapacidadEspacio(error: HttpErrorResponse): boolean {
    return error.status === 409
      && error.error
      && typeof error.error === 'object'
      && error.error.codigo === 'EVENTO_CAPACIDAD_ESPACIO';
  }


  // ============================================================
  // BUSCAR ORGANIZADOR
  // ============================================================

  buscarOrganizadores(): void {

    const texto =
      this.textoOrganizador
        .trim()
        .toLowerCase();


    if (
      this.organizadorSeleccionado &&
      this.textoOrganizador !==
        this.obtenerTextoUsuario(
          this.organizadorSeleccionado
        )
    ) {

      this.organizadorSeleccionado =
        null;

      this.organizadorId =
        null;
    }


    if (!texto) {

      this.usuariosFiltrados =
        [];

      this.mostrarOpcionesOrganizador =
        false;

      return;
    }


    this.usuariosFiltrados =
      this.usuarios
        .filter(
          usuario => {

            const nombre =
              usuario.nombre
                ?.toLowerCase() ??
              '';

            const apellido =
              usuario.apellido
                ?.toLowerCase() ??
              '';

            const email =
              usuario.email
                ?.toLowerCase() ??
              '';

            const nombreCompleto =
              `${nombre} ${apellido}`;


            return (
              nombre.includes(texto) ||
              apellido.includes(texto) ||
              nombreCompleto.includes(texto) ||
              email.includes(texto)
            );
          }
        )
        .slice(
          0,
          8
        );


    this.mostrarOpcionesOrganizador =
      this.usuariosFiltrados.length >
      0;
  }


  // ============================================================
  // SELECCIONAR ORGANIZADOR
  // ============================================================

  seleccionarOrganizador(
    usuario: Usuario
  ): void {

    this.organizadorSeleccionado =
      usuario;

    this.organizadorId =
      usuario.id;

    this.textoOrganizador =
      this.obtenerTextoUsuario(
        usuario
      );

    this.usuariosFiltrados =
      [];

    this.mostrarOpcionesOrganizador =
      false;
  }


  // ============================================================
  // TEXTO USUARIO
  // ============================================================

  obtenerTextoUsuario(
    usuario: Usuario
  ): string {

    return (
      `${usuario.nombre} ${usuario.apellido} - ${usuario.email}`
    );
  }


  // ============================================================
  // GUARDAR CAMBIOS
  // ADMIN
  // ============================================================

  guardarCambios(confirmarAumento = false): void {
    if (this.guardando) {
      return;
    }

    if (confirmarAumento) {
      this.mensajeErrorCapacidad = '';
    }

    this.mensajeExito =
      '';

    this.mensajeError =
      '';


    if (!this.eventoEditando) {
      return;
    }


    if (!this.editCodigo) {

      this.mensajeError =
        'Ingresá el código del evento.';

      return;
    }


    if (!esCodigoValido(this.editCodigo)) {

      this.mensajeError =
        'El código debe tener exactamente 6 caracteres alfanuméricos, sin espacios.';

      return;
    }


    if (
      !this.editNombre.trim()
    ) {

      this.mensajeError =
        'Ingresá el nombre del evento.';

      return;
    }


    if (
      this.editNombre
        .trim()
        .length > 50
    ) {

      this.mensajeError =
        'El nombre no puede superar los 50 caracteres.';

      return;
    }


    if (
      this.editDescripcion
        .trim()
        .length > 500
    ) {

      this.mensajeError =
        'La descripción no puede superar los 500 caracteres.';

      return;
    }


    if (
      this.editParticipantesMaximos ===
        null ||
      this.editParticipantesMaximos <=
        0
    ) {

      this.mensajeError =
        'La cantidad máxima de participantes debe ser mayor a 0.';

      return;
    }


    if (
      this.organizadorId ===
      null
    ) {

      this.mensajeError =
        'Seleccioná un organizador.';

      return;
    }


    const eventoActualizado:
      EventoUpdateDTO = {

      id:
        this.eventoEditando.id,

      codigo:
        normalizarCodigo(this.editCodigo),

      nombre:
        this.editNombre.trim(),

      descripcion:
        this.editDescripcion.trim()
          ? this.editDescripcion.trim()
          : null,

      participantesMaximos:
        Number(
          this.editParticipantesMaximos
        ),

      organizadorId:
        this.organizadorId
    };


    this.guardando =
      true;


    this.eventoService
      .actualizar(
        eventoActualizado,
        confirmarAumento
      )
      .subscribe({

        next: () => {

          this.guardando =
            false;
          this.advertenciaCapacidadVisible = false;
          this.mensajeErrorCapacidad = '';

          this.mensajeExito =
            'Evento actualizado correctamente.';

          this.cancelarEdicion();

          this.cargarEventos();

          this.cdr.detectChanges();
        },


        error: (
          error: HttpErrorResponse
        ) => {

          console.error(
            'Error actualizando evento:',
            error
          );

          this.guardando =
            false;

          if (!confirmarAumento && this.esConflictoCapacidadEspacio(error)) {
            this.mensajeError = '';
            this.mensajeErrorCapacidad = '';
            this.advertenciaCapacidadVisible = true;
            this.cdr.detectChanges();
            return;
          }

          if (confirmarAumento) {
            this.mensajeErrorCapacidad =
              this.obtenerMensajeError(error);
            this.cdr.detectChanges();
            return;
          }

          this.mensajeError =
            this.obtenerMensajeError(
              error
            );

          this.cdr.detectChanges();
        }

      });
  }


  // ============================================================
  // MODAL DESHABILITAR
  // ============================================================

  abrirModalDeshabilitar(
    evento: Evento
  ): void {

    this.eventoSeleccionado =
      evento;

    this.accionModal =
      'deshabilitar';

    this.modalVisible =
      true;

    this.mensajeExito =
      '';

    this.mensajeError =
      '';
  }


  // ============================================================
  // MODAL ACTIVAR
  // ============================================================

  abrirModalActivar(
    evento: Evento
  ): void {

    this.eventoSeleccionado =
      evento;

    this.accionModal =
      'activar';

    this.modalVisible =
      true;

    this.mensajeExito =
      '';

    this.mensajeError =
      '';
  }


  // ============================================================
  // CERRAR MODAL
  // ============================================================

  cerrarModal(): void {

    if (
      this.procesandoEstado
    ) {
      return;
    }


    this.modalVisible =
      false;

    this.eventoSeleccionado =
      null;

    this.accionModal =
      null;

    this.mensajeError =
      '';
  }


  // ============================================================
  // CAMBIAR ESTADO
  // ============================================================

  confirmarCambioEstado(): void {

    if (
      !this.eventoSeleccionado ||
      !this.accionModal
    ) {

      return;
    }


    const evento =
      this.eventoSeleccionado;


    this.procesandoEstado =
      true;

    this.mensajeExito =
      '';

    this.mensajeError =
      '';


    // DESHABILITAR

    if (
      this.accionModal ===
      'deshabilitar'
    ) {

      this.eventoService
        .deshabilitar(
          evento.id
        )
        .subscribe({

          next: () => {

            this.procesandoEstado =
              false;

            this.cerrarModalForzado();

            this.mensajeExito =
              'Evento deshabilitado correctamente.';

            this.cargarEventos();

            this.cdr.detectChanges();
          },


          error: (
            error:
              HttpErrorResponse
          ) => {

            console.error(
              'Error deshabilitando evento:',
              error
            );

            this.procesandoEstado =
              false;

            this.mensajeError =
              this.obtenerMensajeError(
                error
              );

            this.cdr.detectChanges();
          }

        });


      return;
    }


    // ACTIVAR

    this.eventoService
      .activar(
        evento.id
      )
      .subscribe({

        next: () => {

          this.procesandoEstado =
            false;

          this.cerrarModalForzado();

          this.mensajeExito =
            'Evento activado correctamente.';

          this.cargarEventos();

          this.cdr.detectChanges();
        },


        error: (
          error:
            HttpErrorResponse
        ) => {

          console.error(
            'Error activando evento:',
            error
          );

          this.procesandoEstado =
            false;

          this.mensajeError =
            this.obtenerMensajeError(
              error
            );

          this.cdr.detectChanges();
        }

      });
  }


  private cerrarModalForzado(): void {

    this.modalVisible =
      false;

    this.eventoSeleccionado =
      null;

    this.accionModal =
      null;
  }


  // ============================================================
  // ERROR
  // ============================================================

  private obtenerMensajeError(
    error: HttpErrorResponse
  ): string {

    if (
      typeof error.error ===
        'string' &&
      error.error
        .trim()
        .length > 0
    ) {

      return error.error;
    }

    if (
      error.error &&
      typeof error.error === 'object'
    ) {
      const cuerpo = error.error as Record<string, unknown>;
      for (const clave of ['mensaje', 'message', 'detail', 'error']) {
        const valor = cuerpo[clave];
        if (typeof valor === 'string' && valor.trim()) {
          return valor;
        }
      }

      const mensajes = Object.values(cuerpo).filter(
        (valor): valor is string =>
          typeof valor === 'string' && valor.trim().length > 0
      );
      if (mensajes.length > 0) {
        return mensajes.join(' ');
      }
    }

    if (
      error.error &&
      error.error.message
    ) {

      return error.error.message;
    }


    if (
      error.status ===
      409
    ) {

      return (
        'Ya existe otro evento con ese código.'
      );
    }


    if (
      error.status ===
      403
    ) {

      return (
        'No tenés permisos para realizar esta acción.'
      );
    }


    if (
      error.status ===
      400
    ) {

      return (
        'Los datos ingresados no son válidos.'
      );
    }


    if (
      error.status ===
      0
    ) {

      return (
        'No se pudo conectar con el servidor.'
      );
    }


    return (
      'Ocurrió un error al procesar la operación.'
    );
  }
}