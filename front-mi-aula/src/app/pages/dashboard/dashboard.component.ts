import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

import { Solicitud as SolicitudService } from '../../services/solicitud';
import { PermisoService } from '../../services/permiso-service';
import { UsuarioService } from '../../services/usuario-service/usuario-service';
import { UsuarioResponseDto } from '../../models/usuarioResponseDto';


@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent {

  private router =
    inject(Router);

  private solicitudService =
    inject(SolicitudService);

  private usuarioService =
    inject(UsuarioService);

  private permisoService =
    inject(PermisoService);


  usuario =
    signal<UsuarioResponseDto | null>(
      null
    );


  private pendingCount =
    signal<number>(0);


  get pendingSolicitudes(): number {
    return this.pendingCount();
  }


  constructor() {

    this.permisoService
      .obtenerPermisosUsuario()
      .subscribe({
        error: (error) => {
          console.error(
            'No se pudieron obtener los permisos del usuario:',
            error
          );
        }
      });

    // ============================================================
    // USUARIO LOGUEADO
    // ============================================================

    this.usuarioService
      .me()
      .subscribe({

        next: (usuario) => {

          this.usuario.set(
            usuario
          );
        },

        error: (error) => {

          console.error(
            'No se pudo obtener el usuario:',
            error
          );
        }

      });


    // ============================================================
    // SOLICITUDES PENDIENTES
    // ============================================================

    this.solicitudService
      .getSolicitudes()
      .subscribe((sols) => {

        if (!sols) {

          this.pendingCount.set(
            0
          );

          return;
        }


        const pending =
          sols.filter(
            solicitud =>
              solicitud.estado ===
              'PENDIENTE'
          ).length;


        this.pendingCount.set(
          pending
        );
      });
  }


  tienePermiso(...permisosRequeridos: string[]): boolean {
    const permisosUsuario = this.permisoService.permisosUsuario();
    return permisosRequeridos.some((permiso) =>
      permisosUsuario.includes(permiso)
    );
  }


  // ============================================================
  // NAVEGACIÓN
  // ============================================================

  navigateTo(
    path: string | null
  ): void {

    if (
      !path ||
      path === '' ||
      path === '#'
    ) {

      this.router.navigate(
        ['/coming-soon']
      );

      return;
    }


    this.router.navigate([
      path
    ]);
  }
}