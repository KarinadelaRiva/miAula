import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Espacio } from '../../models/espacio';
import { EspacioCreateDto } from '../../models/espacioCreateDto';

@Injectable({
  providedIn: 'root',
})
export class EspacioService {
  private http = inject(HttpClient);
  private baseDatosUrlBack = 'http://localhost:8080/espacios';

  getAll(): Observable<Espacio[]> {
    return this.http.get<Espacio[]>(this.baseDatosUrlBack);
  }

  getActivos(): Observable<Espacio[]> {
    return this.http.get<Espacio[]>(`${this.baseDatosUrlBack}/activos`);
  }

  getEspacioById(id: number): Observable<Espacio> {
    return this.http.get<Espacio>(`${this.baseDatosUrlBack}/${id}`);
  }

  actualizarEspacio(espacio: Espacio, forzarReduccion = false): Observable<void> {
    return this.http.put<void>(this.baseDatosUrlBack, espacio, {
      params: { forzarReduccion },
    });
  }

  actualizarEstado(id: number, activo: boolean): Observable<Espacio> {
    return this.http.patch<Espacio>(`${this.baseDatosUrlBack}/${id}`, { activo });
  }

  eliminarById(id: number): Observable<void> {
    return this.http.put<void>(`${this.baseDatosUrlBack}/${id}`, null);
  }

  reactivarById(id: number): Observable<Espacio> {
    return this.http.patch<Espacio>(`${this.baseDatosUrlBack}/${id}`, { activo: true });
  }

  crear(espacioNuevo: EspacioCreateDto): Observable<Espacio> {
    return this.http.post<Espacio>(this.baseDatosUrlBack, espacioNuevo);
  }

  obtenerEspaciosPaginados(
    pagina: number,
    limite: number,
    filtroTexto?: string,
    filtroEstado?: string | boolean,
    filtroPiso?: string | number
  ): Observable<{ espacios: Espacio[]; total: number; pisos: number[] }> {
    return this.http.get<Espacio[]>(this.baseDatosUrlBack, { observe: 'response' }).pipe(
      map((response) => {
        const todosLosEspacios = response.body || [];
        const pisos = [...new Set(todosLosEspacios.map((espacio) => espacio.nroPiso))]
          .sort((a, b) => a - b);
        let espacios = todosLosEspacios;

        if (filtroTexto && filtroTexto.trim() !== '') {
          const textoLower = filtroTexto.toLowerCase();
          espacios = espacios.filter(
            (espacio) =>
              espacio.codigo.toLowerCase().includes(textoLower) ||
              espacio.nombre.toLowerCase().includes(textoLower) ||
              String(espacio.nroPiso).includes(textoLower)
          );
        }

        if (filtroEstado !== undefined && filtroEstado !== '') {
          const valorEstado = String(filtroEstado).toLowerCase();
          const activo = valorEstado === 'true' || valorEstado === '1';
          espacios = espacios.filter((espacio) => espacio.activo === activo);
        }

        if (filtroPiso !== undefined && filtroPiso !== '') {
          espacios = espacios.filter((espacio) => espacio.nroPiso === Number(filtroPiso));
        }

        const inicio = (pagina - 1) * limite;
        const fin = inicio + limite;

        return {
          espacios: espacios.slice(inicio, fin),
          total: espacios.length,
          pisos,
        };
      })
    );
  }
}
