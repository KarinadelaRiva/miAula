import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Notificacion,
  NotificacionesCount
} from '../../models/notificacion';

@Injectable({
  providedIn: 'root',
})
export class NotificacionService {

  private readonly apiUrl =
    'http://localhost:8080/notificaciones';

  constructor(private http: HttpClient) {}

  // Obtener el historial completo
  obtenerMisNotificaciones(): Observable<Notificacion[]> {
    return this.http.get<Notificacion[]>(this.apiUrl);
  }

  // Obtener solamente las notificaciones no leídas
  obtenerNoLeidas(): Observable<Notificacion[]> {
    return this.http.get<Notificacion[]>(
      `${this.apiUrl}/no-leidas`
    );
  }

  // Obtener la cantidad de notificaciones no leídas
  contarNoLeidas(): Observable<NotificacionesCount> {
    return this.http.get<NotificacionesCount>(
      `${this.apiUrl}/no-leidas/count`
    );
  }

  // Marcar una notificación como leída
  marcarComoLeida(id: number): Observable<Notificacion> {
    return this.http.patch<Notificacion>(
      `${this.apiUrl}/${id}/leer`,
      {}
    );
  }

  // Marcar todas las notificaciones como leídas
  marcarTodasComoLeidas(): Observable<void> {
    return this.http.patch<void>(
      `${this.apiUrl}/leer-todas`,
      {}
    );
  }
}