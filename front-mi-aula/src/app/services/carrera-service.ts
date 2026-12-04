import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Materia } from './materia-service/materia-service';

export interface Carrera {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
}

export interface CarreraUpdate {
  codigo: string;
  nombre: string;
}

export interface CarreraCreate {
  codigo: string;
  nombre: string;
}

@Injectable({
  providedIn: 'root',
})
export class CarreraService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/carreras';

  obtenerTodasParaAdministracion(): Observable<Carrera[]> {
    return this.http.get<Carrera[]>(`${this.baseUrl}/administracion`);
  }

  crear(carrera: CarreraCreate): Observable<Carrera> {
    return this.http.post<Carrera>(this.baseUrl, carrera);
  }

  obtenerMateriasPorCarrera(carreraId: number): Observable<Materia[]> {
    return this.http.get<Materia[]>(`${this.baseUrl}/${carreraId}/materias`);
  }

  actualizar(carreraId: number, carrera: CarreraUpdate): Observable<Carrera> {
    return this.http.put<Carrera>(`${this.baseUrl}/${carreraId}`, carrera);
  }

  asignarMateria(carreraId: number, materiaId: number): Observable<Materia> {
    return this.http.post<Materia>(
      `${this.baseUrl}/${carreraId}/materias/${materiaId}`,
      {},
    );
  }

  quitarMateria(carreraId: number, materiaId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${carreraId}/materias/${materiaId}`);
  }

  actualizarEstado(carreraId: number, activo: boolean): Observable<Carrera> {
    return this.http.patch<Carrera>(`${this.baseUrl}/${carreraId}/estado`, { activo });
  }
}