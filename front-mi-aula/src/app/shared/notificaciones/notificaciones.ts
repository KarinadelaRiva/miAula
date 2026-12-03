
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  catchError,
  EMPTY,
  merge,
  Subject,
  switchMap,
  timer
} from 'rxjs';

import { Notificacion } from '../../models/notificacion';
import { NotificacionService } from '../../services/notificacion-service/notificacion-service';

@Component({
  selector: 'app-notificaciones',
  imports: [DatePipe],
  templateUrl: './notificaciones.html',
  styleUrl: './notificaciones.css'
})
export class Notificaciones implements OnInit {

  private notificacionService = inject(NotificacionService);
  private destroyRef = inject(DestroyRef);private elemento: ElementRef<HTMLElement> = inject(ElementRef);

  private actualizarContador$ = new Subject<void>();

  cantidadNoLeidas = signal(0);
  notificaciones = signal<Notificacion[]>([]);

  mostrarPanel = signal(false);
  cargando = signal(false);
  procesando = signal(false);

  error = signal('');
  errorOperacion = signal('');

  ngOnInit(): void {
    this.iniciarActualizacionAutomatica();
  }

  // Actualiza el contador cada 30 segundos
  // y cuando se solicita una actualización manual.
  private iniciarActualizacionAutomatica(): void {

    merge(
      timer(0, 30000),
      this.actualizarContador$
    )
      .pipe(
        switchMap(() =>
          this.notificacionService.contarNoLeidas().pipe(
            catchError(error => {
              console.error(
                'Error al actualizar el contador',
                error
              );

              return EMPTY;
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(respuesta => {
        this.cantidadNoLeidas.set(respuesta.cantidad);
      });
  }

  // Solicita una actualización inmediata del contador.
  actualizarContador(): void {
    this.actualizarContador$.next();
  }

  // Abre o cierra el panel.
  alternarPanel(): void {

    this.mostrarPanel.update(valor => !valor);

    if (this.mostrarPanel()) {
      this.cargarNotificaciones();
      this.actualizarContador();
    }
  }

  cerrarPanel(): void {
    this.mostrarPanel.set(false);
  }

  // Cierra el panel al hacer clic fuera.
  @HostListener('document:click', ['$event'])
  cerrarAlHacerClickFuera(event: MouseEvent): void {

    if (
      this.mostrarPanel() &&
      event.target instanceof Node &&
      !this.elemento.nativeElement.contains(event.target)
    ) {
      this.cerrarPanel();
    }
  }

  // Cierra el panel al presionar Escape.
  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {

    if (this.mostrarPanel()) {
      this.cerrarPanel();

      const boton = this.elemento.nativeElement
      .querySelector<HTMLButtonElement>('.notificacion-btn');

       boton?.focus();
    }
  }

  // Obtiene las notificaciones del usuario autenticado.
  cargarNotificaciones(): void {

    if (this.cargando() || this.procesando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set('');
    this.errorOperacion.set('');

    this.notificacionService.obtenerMisNotificaciones()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: respuesta => {
          this.notificaciones.set(respuesta);
          this.cargando.set(false);
        },

        error: () => {
          this.error.set(
            'No se pudieron cargar las notificaciones.'
          );

          this.cargando.set(false);
        }
      });
  }

  // Marca una notificación individual como leída.
  marcarComoLeida(notificacion: Notificacion): void {

    if (
      notificacion.leida ||
      this.procesando() ||
      this.cargando()
    ) {
      return;
    }

    this.procesando.set(true);
    this.errorOperacion.set('');

    this.notificacionService
      .marcarComoLeida(notificacion.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: notificacionActualizada => {

          this.notificaciones.update(lista =>
            lista.map(item =>
              item.id === notificacionActualizada.id
                ? notificacionActualizada
                : item
            )
          );

          this.actualizarContador();
          this.procesando.set(false);
        },

        error: () => {

          this.errorOperacion.set(
            'No se pudo marcar la notificación como leída.'
          );

          this.procesando.set(false);
        }
      });
  }

  // Marca todas las notificaciones como leídas.
  marcarTodasComoLeidas(): void {

    if (
      this.procesando() ||
      this.cargando() ||
      (
        this.cantidadNoLeidas() === 0 &&
        !this.notificaciones().some(item => !item.leida)
      )
    ) {
      return;
    }

    this.procesando.set(true);
    this.errorOperacion.set('');

    this.notificacionService.marcarTodasComoLeidas()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: () => {

          this.procesando.set(false);

          this.actualizarContador();
          this.cargarNotificaciones();
        },

        error: () => {

          this.errorOperacion.set(
            'No se pudieron marcar todas las notificaciones como leídas.'
          );

          this.procesando.set(false);
        }
      });
  }
}
