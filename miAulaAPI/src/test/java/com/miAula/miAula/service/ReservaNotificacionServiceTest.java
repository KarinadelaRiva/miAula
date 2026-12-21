package com.miAula.miAula.service;

import com.miAula.miAula.entities.Comision;
import com.miAula.miAula.entities.Evento;
import com.miAula.miAula.entities.Espacio;
import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import com.miAula.miAula.events.NotificacionEvent;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class ReservaNotificacionServiceTest {

    @Test
    void notificaCadaReasignacionAlSolicitanteActualConLosDatosDeLaReserva() {
        ApplicationEventPublisher eventPublisher = mock(ApplicationEventPublisher.class);
        ReservaNotificacionService service = new ReservaNotificacionService(eventPublisher);
        Usuario nuevoResponsable = Usuario.builder().id(17L).build();
        Reserva reserva = Reserva.builder()
                .id(42L)
                .solicitante(nuevoResponsable)
                .comision(Comision.builder().nombre("Comisión A").build())
                .espacio(Espacio.builder().nombre("Aula 1").build())
                .diaDeInicio(LocalDate.of(2026, 3, 2))
                .diaDeFin(LocalDate.of(2026, 6, 29))
                .build();

        service.notificarReservaReasignada(reserva);
        service.notificarReservaReasignada(reserva);

        ArgumentCaptor<NotificacionEvent> notificacionCaptor =
                ArgumentCaptor.forClass(NotificacionEvent.class);
        verify(eventPublisher, times(2)).publishEvent(notificacionCaptor.capture());
        List<NotificacionEvent> notificaciones = notificacionCaptor.getAllValues();

        assertEquals(17L, notificaciones.get(0).destinatarioId());
        assertEquals(TipoNotificacion.RESERVA_ASIGNADA, notificaciones.get(0).tipo());
        assertEquals("Nueva reserva asignada", notificaciones.get(0).titulo());
        assertEquals(
                "Se te asignó una nueva reserva para la comisión Comisión A, "
                        + "en el espacio Aula 1, desde el 2026-03-02 hasta el 2026-06-29.",
                notificaciones.get(0).mensaje()
        );
        assertEquals(TipoReferenciaNotificacion.RESERVA, notificaciones.get(0).referenciaTipo());
        assertEquals(42L, notificaciones.get(0).referenciaId());
        assertTrue(notificaciones.get(0).claveUnica().startsWith("RESERVA_ASIGNADA:42:17:"));
        assertNotEquals(notificaciones.get(0).claveUnica(), notificaciones.get(1).claveUnica());
    }

    @Test
    void notificaLaFinalizacionDeLaReservaAlSolicitanteAnterior() {
        ApplicationEventPublisher eventPublisher = mock(ApplicationEventPublisher.class);
        ReservaNotificacionService service = new ReservaNotificacionService(eventPublisher);
        Usuario responsableAnterior = Usuario.builder().id(23L).build();
        Reserva reserva = Reserva.builder()
                .id(51L)
                .solicitante(responsableAnterior)
                .evento(Evento.builder().nombre("Jornada académica").build())
                .espacio(Espacio.builder().nombre("Aula Magna").build())
                .diaDeFin(LocalDate.of(2026, 8, 31))
                .build();

        service.notificarReservaFinalizadaPorReasignacion(reserva);

        ArgumentCaptor<NotificacionEvent> notificacionCaptor =
                ArgumentCaptor.forClass(NotificacionEvent.class);
        verify(eventPublisher).publishEvent(notificacionCaptor.capture());
        NotificacionEvent notificacion = notificacionCaptor.getValue();

        assertEquals(23L, notificacion.destinatarioId());
        assertEquals(TipoNotificacion.RESERVA_FINALIZADA_ANTICIPADAMENTE, notificacion.tipo());
        assertEquals("Reserva finalizada anticipadamente", notificacion.titulo());
        assertTrue(notificacion.mensaje().contains("el evento Jornada académica"));
        assertTrue(
                notificacion.claveUnica().startsWith("RESERVA_FINALIZADA_ANTICIPADAMENTE:51:23:")
        );
    }
}
