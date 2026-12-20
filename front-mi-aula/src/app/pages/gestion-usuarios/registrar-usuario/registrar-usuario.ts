import { Component, inject, OnInit, signal,effect} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { UsuarioService } from '../../../services/usuario-service/usuario-service';
import { RolService } from '../../../services/rol-service/rol-service';
import { AuthService, PASSWORD_PATTERN } from '../../../auth/service/auth-service';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UsuarioCreateDto } from '../../../models/usuarioCreateDto';
import { Rol } from '../../../models/rol';

@Component({
  selector: 'app-registrar-usuario',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './registrar-usuario.html',
  styleUrl: './registrar-usuario.css',
})
export class RegistrarUsuario implements OnInit {
  private usuarioService = inject(UsuarioService);
  private rolService = inject(RolService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);

  error = signal('');
  mensajeExito = signal('');
  rolesDisponibles = signal<Rol[]>([]);
  cargandoRoles = signal(true);
  enviando = signal(false);

  constructor() {
    effect((onCleanup) => {
      const error = this.error();
      const exito = this.mensajeExito();

      if (error || exito) {
        const temporizador = setTimeout(() => {
          this.error.set('');
          this.mensajeExito.set('');
        }, 5000);

        onCleanup(() => clearTimeout(temporizador));
      }
    });
  }


  form = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(30)]],
    apellido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(50)]],
    password: [
      '',
      [Validators.required, Validators.minLength(8), Validators.maxLength(255), Validators.pattern(PASSWORD_PATTERN)],
    ],
    passwordConfirmar: ['', [Validators.required]],
    roles: this.fb.control<string[]>([], Validators.required),
  });

  get rolesSeleccionados(): string[] {
    return this.form.controls.roles.value ?? [];
  }

  ngOnInit(): void {
    this.rolService.obtenerTodos().subscribe({
      next: (roles) => {
        this.rolesDisponibles.set(roles);
        this.cargandoRoles.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error cargando roles disponibles:', error);
        this.cargandoRoles.set(false);
        this.error.set(
          error.status === 401 || error.status === 403
            ? 'No tenés permiso para consultar los roles disponibles.'
            : 'No se pudieron cargar los roles disponibles.'
        );
      },
    });
  }

  cambiarRol(nombreRol: string, event: Event): void {
    const seleccionados = new Set(this.rolesSeleccionados);
    if ((event.target as HTMLInputElement).checked) {
      seleccionados.add(nombreRol);
    } else {
      seleccionados.delete(nombreRol);
    }

    this.form.controls.roles.setValue([...seleccionados]);
    this.form.controls.roles.markAsDirty();
    this.form.controls.roles.markAsTouched();
  }

  enviar() {
    if (this.form.invalid) {
      return;
    }

    this.mensajeExito.set('');
    this.error.set('');

    if (!this.auth.validarPassword(this.form.value.password!, this.form.value.passwordConfirmar!)) {
      this.error.set('Repita correctamente la contraseña');
      return;
    }

    const usuario = this.buildUsuario();
    if (!usuario) {
      this.error.set('Seleccioná al menos un rol válido.');
      return;
    }

    this.usuarioService.existePorEmail(this.form.value.email!).subscribe({
      next: (existe) => {
        if (existe) {
          this.error.set('Ya existe un usuario registrado con este Email');
          this.enviando.set(false);
          return;
        }

        this.usuarioService.crear(usuario).subscribe({
          next: () => {
            this.mensajeExito.set('¡Usuario creado exitosamente!');
            this.form.reset();
          },
          error: (err) => {
            console.error('Error al registrar el nuevo usuario:', err);
            this.error.set('Error al registrar el nuevo usuario');
          },
        });
      },
      error: (err) => {
        console.error('Error al verificar el email:', err);
        this.error.set('Error al verificar el email');
      },
    });
  }

  private buildUsuario(): UsuarioCreateDto | null {
    const roles = this.form.value.roles ?? [];
    const rolesValidos = roles.length > 0 && roles.every((nombreRol) =>
      this.rolesDisponibles().some((rolDisponible) =>
        rolDisponible.nombre.toLowerCase() === nombreRol
      )
    );
    if (!rolesValidos) {
      return null;
    }

    return {
      nombre: this.form.value.nombre!,
      apellido: this.form.value.apellido!,
      password: this.form.value.password!,
      roles,
      email: this.form.value.email!,
    };
  }
}
