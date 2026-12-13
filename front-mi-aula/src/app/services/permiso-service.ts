import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PermisoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/usuarios/me/permisos';

  permisosUsuario = signal<string[]>([]);

  tienePermiso(...permisosRequeridos: string[]): boolean {
    const permisosUsuario = this.permisosUsuario();
    return permisosRequeridos.some((permiso) =>
      permisosUsuario.includes(permiso)
    );
  }

  obtenerPermisosUsuario(): Observable<string[]> {
    return this.http.get<string[]>(this.apiUrl).pipe(
      tap((permisos) => this.permisosUsuario.set(permisos))
    );
  }
}
