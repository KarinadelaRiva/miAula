import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Rol, RolRequest } from '../../models/rol';

@Injectable({
  providedIn: 'root',
})
export class RolService {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://localhost:8080/roles';

  obtenerTodos(): Observable<Rol[]> {
    return this.http.get<Rol[]>(this.api);
  }

  obtenerPermisos(): Observable<string[]> {
    return this.http.get<string[]>(`${this.api}/permisos`);
  }

  crear(rol: RolRequest): Observable<Rol> {
    return this.http.post<Rol>(this.api, rol);
  }

  actualizar(id: number, rol: RolRequest): Observable<Rol> {
    return this.http.put<Rol>(`${this.api}/${id}`, rol);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
