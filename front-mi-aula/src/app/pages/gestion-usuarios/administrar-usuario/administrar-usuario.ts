import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { Usuario } from '../../../models/usuario';
import { Rol } from '../../../models/rol';
import { RolService } from '../../../services/rol-service/rol-service';
import { PermisoService } from '../../../services/permiso-service';

@Component({
  selector: 'app-administrar-usuario',
  imports: [RouterLink, FormsModule],
  templateUrl: './administrar-usuario.html',
  styleUrl: './administrar-usuario.css',
})
export class AdministrarUsuario implements OnInit {
  private readonly correosProtegidos = new Set(['admin@gmail.com', 'profe@gmail.com']);

  usuarioService = inject(UsuarioService);
  readonly permisoService = inject(PermisoService);
  private rolService = inject(RolService);
  usuarioLogueadoId = signal<number | null>(null);
  paginaActual = signal(1);
  limite = 8;
  totalPaginas = signal(0);
  filtroRol = signal('');
  filtroBusqueda = signal('');
  filtroActivo = signal<string | boolean>('true');
  usuarioSeleccionado = signal<Usuario | null>(null);
  usuarioEditando = signal<Usuario | null>(null);
  usuarioParaRestablecer = signal<Usuario | null>(null);
  restableciendoUsuarioId = signal<number | null>(null);
  errorRestablecimiento = signal('');
  rolesDisponibles = signal<Rol[]>([]);
  cargandoRoles = signal(true);
  errorRoles = signal('');
  nombreEditado = '';
  apellidoEditado = '';
  emailEditado = '';
  rolesEditados: string[] = [];
  mensaje = signal('');
  errorEdicion = signal('');
  errorEdicionDetalles = signal<string[]>([]);

  listaUsuarios = signal<Usuario[]>([]);
  private todosLosUsuarios = signal<Usuario[]>([]);

  ngOnInit() {
    this.cargarRoles();
    this.cargarUsuarios();
    this.usuarioService.me().subscribe({
      next: (usuario) => this.usuarioLogueadoId.set(usuario.id),
      error: (error) => console.error('No se pudo obtener el usuario autenticado:', error),
    });
  }

  private cargarRoles() {
    this.rolService.obtenerTodos().subscribe({
      next: (roles) => {
        this.rolesDisponibles.set(roles);
        this.cargandoRoles.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando roles disponibles:', error);
        this.cargandoRoles.set(false);
        this.errorRoles.set(
          this.obtenerMensajeError(error, 'No se pudieron cargar los roles disponibles.')
        );
      },
    });
  }

  cargarUsuarios() {
    this.usuarioService.getAll().subscribe({
      next: (usuarios) => {
        this.todosLosUsuarios.set(usuarios);
        this.actualizarUsuariosVisibles();
      },
    });
  }

  aplicarFiltros() {
    this.paginaActual.set(1);
    this.actualizarUsuariosVisibles();
  }

  siguientePagina() {
    if (this.paginaActual() < this.totalPaginas()) {
      this.paginaActual.set(this.paginaActual() + 1);
      this.actualizarUsuariosVisibles();
    }
  }

  anteriorPagina() {
    if (this.paginaActual() > 1) {
      this.paginaActual.set(this.paginaActual() - 1);
      this.actualizarUsuariosVisibles();
    }
  }

  private actualizarUsuariosVisibles() {
    const texto = this.filtroBusqueda().trim().toLocaleLowerCase();
    const rol = this.filtroRol();
    const estado = this.filtroActivo();

    const usuariosFiltrados = this.todosLosUsuarios().filter((usuario) => {
      const coincideTexto =
        !texto ||
        `${usuario.nombre} ${usuario.apellido} ${usuario.email}`
          .toLocaleLowerCase()
          .includes(texto);
      const coincideRol = !rol || usuario.roles.some((usuarioRol) => usuarioRol === rol);
      const coincideEstado =
        estado === '' || usuario.activo === (estado === true || estado === 'true');

      return coincideTexto && coincideRol && coincideEstado;
    });

    this.totalPaginas.set(Math.ceil(usuariosFiltrados.length / this.limite));
    const ultimaPagina = Math.max(this.totalPaginas(), 1);
    if (this.paginaActual() > ultimaPagina) {
      this.paginaActual.set(ultimaPagina);
    }

    const inicio = (this.paginaActual() - 1) * this.limite;
    this.listaUsuarios.set(usuariosFiltrados.slice(inicio, inicio + this.limite));
  }

  abrirModal(usuario: Usuario) {
    this.mensaje.set('');
    this.usuarioSeleccionado.set(usuario);
  }

  esUsuarioProtegido(usuario: Usuario): boolean {
    return this.correosProtegidos.has(usuario.email.trim().toLowerCase());
  }

  cerrarModal() {
    this.usuarioSeleccionado.set(null);
    this.mensaje.set('');
  }

  editarUsuario(usuario: Usuario) {
    this.usuarioEditando.set(usuario);
    this.nombreEditado = usuario.nombre;
    this.apellidoEditado = usuario.apellido;
    this.emailEditado = usuario.email;
    this.rolesEditados = [...(usuario.roles ?? [])];
    this.errorEdicion.set('');
    this.errorEdicionDetalles.set([]);
    this.mensaje.set('');
  }

  cambiarRolEditado(nombreRol: string, event: Event): void {
    const seleccionados = new Set(this.rolesEditados);
    if ((event.target as HTMLInputElement).checked) {
      seleccionados.add(nombreRol);
    } else {
      seleccionados.delete(nombreRol);
    }
    this.rolesEditados = [...seleccionados];
  }

  cancelarEdicion() {
    this.usuarioEditando.set(null);
    this.nombreEditado = '';
    this.apellidoEditado = '';
    this.emailEditado = '';
    this.rolesEditados = [];
    this.errorEdicion.set('');
    this.errorEdicionDetalles.set([]);
  }

  guardarEdicion() {
    this.errorEdicionDetalles.set([]);
    const usuario = this.usuarioEditando();
    const nombre = this.nombreEditado.trim();
    const apellido = this.apellidoEditado.trim();
    const email = this.emailEditado.trim();

    if (!usuario || !nombre || !apellido || !email) {
      this.errorEdicion.set('Completá nombre, apellido y email.');
      return;
    }

    const rolesValidos = this.rolesEditados.length > 0 && this.rolesEditados.every((nombreRol) =>
      this.rolesDisponibles().some((rolDisponible) =>
        rolDisponible.nombre.toLowerCase() === nombreRol
      )
    );
    if (!rolesValidos) {
      this.errorEdicion.set('Seleccioná al menos un rol válido.');
      return;
    }

    const rolesActuales = usuario.roles ?? [];
    if (usuario.id === this.usuarioLogueadoId() && !this.mismosRoles(this.rolesEditados, rolesActuales)) {
      this.errorEdicion.set('No podés cambiar tu propio rol desde la administración de usuarios.');
      return;
    }

    this.errorEdicion.set('');
    this.usuarioService.actualizarUsuarioAdmin(usuario.id, {
      nombre,
      apellido,
      email,
      roles: [...this.rolesEditados],
    }).subscribe({
      next: () => {
        this.mensaje.set('Usuario actualizado correctamente.');
        this.cancelarEdicion();
        this.cargarUsuarios();
      },
      error: (error: HttpErrorResponse) =>
        this.mostrarErrorEdicion(
          error,
          'No se pudo actualizar el usuario.'
        ),
    });
  }

  private mostrarErrorEdicion(error: HttpErrorResponse, alternativa: string): void {
    const resultado = this.obtenerMensajeConDetalles(error, alternativa);
    this.errorEdicion.set(resultado.mensaje);
    this.errorEdicionDetalles.set(resultado.detalles);
  }

  private mismosRoles(primero: string[], segundo: string[]): boolean {
    return primero.length === segundo.length && primero.every((rol) => segundo.includes(rol));
  }

  eliminar(){
    const usuario = this.usuarioSeleccionado();
    if (!usuario) return;
    if (this.seleccionadoIgualLogueado()) {
      this.mensaje.set('No podés eliminar tu propio usuario.');
      return;
    }
    if (this.esUsuarioProtegido(usuario)) {
      this.mensaje.set('Esta cuenta está protegida y no se puede eliminar.');
      return;
    }

    this.usuarioService.eliminarById(String(usuario.id)).subscribe({
      next: () => {
        this.usuarioSeleccionado.set(null);
        this.mensaje.set('Usuario eliminado correctamente.');
        this.cargarUsuarios();
      },
      error: (error: HttpErrorResponse) =>
        this.mensaje.set(this.obtenerMensajeError(error, 'No se pudo deshabilitar el usuario.')),
    });
  }

  reactivar() {
    const usuario = this.usuarioSeleccionado();
    if (!usuario) return;

    this.usuarioService.reactivarById(String(usuario.id)).subscribe({
      next: () => {
        this.usuarioSeleccionado.set(null);
        this.mensaje.set('Usuario reactivado correctamente.');
        this.cargarUsuarios();
      },
      error: (error: HttpErrorResponse) =>
        this.mensaje.set(this.obtenerMensajeError(error, 'No se pudo reactivar el usuario.')),
    });
  }

  abrirConfirmacionRestablecimiento(usuario: Usuario) {
    this.errorRestablecimiento.set('');
    this.mensaje.set('');
    if (this.esUsuarioLogueado(usuario)) {
      this.mensaje.set('No podés restablecer la clave de tu propia cuenta.');
      return;
    }
    this.usuarioParaRestablecer.set(usuario);
  }

  cerrarConfirmacionRestablecimiento() {
    if (this.restableciendoUsuarioId() !== null) return;
    this.usuarioParaRestablecer.set(null);
    this.errorRestablecimiento.set('');
  }

  confirmarRestablecimiento() {
    const usuario = this.usuarioParaRestablecer();
    if (!usuario || this.restableciendoUsuarioId() !== null) return;
    if (this.esUsuarioLogueado(usuario)) {
      this.errorRestablecimiento.set('No podés restablecer la clave de tu propia cuenta.');
      return;
    }

    this.errorRestablecimiento.set('');
    this.restableciendoUsuarioId.set(usuario.id);
    this.usuarioService.restablecerPassword(usuario.id).subscribe({
      next: () => {
        this.restableciendoUsuarioId.set(null);
        this.usuarioParaRestablecer.set(null);
        this.mensaje.set(`Se restableció la contraseña y se envió un email a ${usuario.email}.`);
      },
      error: (error: HttpErrorResponse) => {
        this.restableciendoUsuarioId.set(null);
        this.errorRestablecimiento.set(
          this.obtenerMensajeError(error, 'No se pudo restablecer la contraseña.')
        );
      },
    });
  }

  private obtenerMensajeError(error: HttpErrorResponse, mensajePredeterminado: string): string {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error && typeof error.error === 'object') {
      const cuerpo = error.error as Record<string, unknown>;
      for (const clave of ['mensaje', 'message', 'detail', 'error']) {
        const valor = cuerpo[clave];
        if (typeof valor === 'string' && valor.trim()) {
          return valor;
        }
      }
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verificá tu conexión e intentá nuevamente.';
    }

    return mensajePredeterminado;
  }

  private obtenerMensajeConDetalles(
    error: HttpErrorResponse,
    mensajePredeterminado: string
  ): { mensaje: string; detalles: string[] } {
    const mensaje = this.obtenerMensajeError(error, mensajePredeterminado);
    if (!error.error || typeof error.error !== 'object' || Array.isArray(error.error)) {
      return { mensaje, detalles: [] };
    }

    const cuerpo = error.error as Record<string, unknown>;
    const detalles = Array.isArray(cuerpo['errores'])
      ? cuerpo['errores'].filter(
          (valor): valor is string => typeof valor === 'string' && valor.trim().length > 0
        )
      : [];
    return { mensaje, detalles };
  }

  seleccionadoIgualLogueado(): boolean {
    const usuarioId = this.usuarioSeleccionado()?.id;
    const usuarioLogueadoId = this.usuarioLogueadoId();
    return usuarioLogueadoId === null || usuarioId === usuarioLogueadoId;
  }

  esUsuarioLogueado(usuario: Usuario): boolean {
    const usuarioLogueadoId = this.usuarioLogueadoId();
    return usuarioLogueadoId === null || usuario.id === usuarioLogueadoId;
  }
}
