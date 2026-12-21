package com.miAula.miAula.service;

import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import com.miAula.miAula.events.NotificacionEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class ReservaNotificacionService {

    private final ApplicationEventPublisher eventPublisher;

    public ReservaNotificacionService(ApplicationEventPublisher eventPublisher) {
        this.eventPublisher = eventPublisher;
    }

    public void notificarReservaAsignada(Reserva reserva) {
        Usuario destinatario = reserva.getSolicitante();
        publicarNotificacionReservaAsignada(
                reserva,
                "RESERVA_ASIGNADA:" + reserva.getId() + ":" + destinatario.getId()
        );
    }

    public void notificarReservaReasignada(Reserva reserva) {
        Usuario destinatario = reserva.getSolicitante();
        publicarNotificacionReservaAsignada(
                reserva,
                "RESERVA_ASIGNADA:"
                        + reserva.getId()
                        + ":"
                        + destinatario.getId()
                        + ":"
                        + UUID.randomUUID()
        );
    }

    private void publicarNotificacionReservaAsignada(Reserva reserva, String claveUnica) {
        Usuario destinatario = reserva.getSolicitante();
        String titulo = "Nueva reserva asignada";
        String mensaje =
                "Se te asignó una nueva reserva para "
                        + descripcionDestino(reserva)
                        + ", en el espacio "
                        + reserva.getEspacio().getNombre()
                        + ", desde el "
                        + reserva.getDiaDeInicio()
                        + " hasta el "
                        + reserva.getDiaDeFin()
                        + ".";

        eventPublisher.publishEvent(new NotificacionEvent(
                destinatario.getId(),
                TipoNotificacion.RESERVA_ASIGNADA,
                titulo,
                mensaje,
                TipoReferenciaNotificacion.RESERVA,
                reserva.getId(),
                null,
                claveUnica
        ));
    }

    public void notificarFinalizacionAnticipada(Reserva reserva) {
        Usuario destinatario = reserva.getSolicitante();
        publicarNotificacionFinalizacionAnticipada(
                reserva,
                destinatario,
                "RESERVA_FINALIZADA_ANTICIPADAMENTE:"
                        + reserva.getId()
                        + ":"
                        + destinatario.getId()
        );
    }

    public void notificarReservaFinalizadaPorReasignacion(Reserva reserva) {
        Usuario destinatario = reserva.getSolicitante();
        publicarNotificacionFinalizacionAnticipada(
                reserva,
                destinatario,
                "RESERVA_FINALIZADA_ANTICIPADAMENTE:"
                        + reserva.getId()
                        + ":"
                        + destinatario.getId()
                        + ":"
                        + UUID.randomUUID()
        );
    }

    private void publicarNotificacionFinalizacionAnticipada(
            Reserva reserva,
            Usuario destinatario,
            String claveUnica
    ) {
        String titulo = "Reserva finalizada anticipadamente";
        String mensaje =
                "La reserva para "
                        + descripcionDestino(reserva)
                        + " en el espacio "
                        + reserva.getEspacio().getNombre()
                        + " fue finalizada anticipadamente por un usuario autorizado. "
                        + "La fecha de finalización prevista era "
                        + reserva.getDiaDeFin()
                        + ".";

        eventPublisher.publishEvent(new NotificacionEvent(
                destinatario.getId(),
                TipoNotificacion.RESERVA_FINALIZADA_ANTICIPADAMENTE,
                titulo,
                mensaje,
                TipoReferenciaNotificacion.RESERVA,
                reserva.getId(),
                null,
                claveUnica
        ));
    }

    private String descripcionDestino(Reserva reserva) {
        return reserva.getEvento() != null
                ? "el evento " + reserva.getEvento().getNombre()
                : "la comisión " + reserva.getComision().getNombre();
    }
}
