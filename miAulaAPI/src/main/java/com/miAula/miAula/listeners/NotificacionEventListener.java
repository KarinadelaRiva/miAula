package com.miAula.miAula.listeners;

import com.miAula.miAula.entities.Notificacion;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.events.NotificacionEvent;
import com.miAula.miAula.service.EmailService;
import com.miAula.miAula.service.NotificacionService;
import com.miAula.miAula.service.UsuarioService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificacionEventListener {

    private static final Logger logger =
            LoggerFactory.getLogger(NotificacionEventListener.class);

    private final NotificacionService notificacionService;
    private final EmailService emailService;
    private final UsuarioService usuarioService;

    public NotificacionEventListener(
            NotificacionService notificacionService,
            EmailService emailService,
            UsuarioService usuarioService
    ) {
        this.notificacionService = notificacionService;
        this.emailService = emailService;
        this.usuarioService = usuarioService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Async
    public void procesarNotificacion(NotificacionEvent evento) {

        try {
            Notificacion notificacion = notificacionService.crear(
                    evento.destinatarioId(),
                    evento.tipo(),
                    evento.titulo(),
                    evento.mensaje(),
                    evento.referenciaTipo(),
                    evento.referenciaId(),
                    evento.urlDestino(),
                    evento.claveUnica()
            );

            /*
             * Si devuelve null significa que ya existía una notificación
             * con la misma clave única.
             *
             * En ese caso tampoco enviamos nuevamente el correo.
             */
            if (notificacion == null) {
                return;
            }

            Usuario destinatario =
                    usuarioService.obtenerPorId(evento.destinatarioId());

            String mensajeEmail = construirMensajeEmail(evento);

            emailService.enviar(
                    destinatario.getEmail(),
                    evento.titulo(),
                    mensajeEmail
            );

        } catch (RuntimeException e) {
            /*
             * Una falla del sistema de notificaciones
             * no debe revertir ni hacer fallar la operación
             * principal que ya fue confirmada.
             */
            logger.error(
                    "Error procesando notificación de tipo {} para usuario {}: {}",
                    evento.tipo(),
                    evento.destinatarioId(),
                    e.getMessage(),
                    e
            );
        }
    }

    private String construirMensajeEmail(NotificacionEvent evento) {

        StringBuilder mensaje = new StringBuilder(evento.mensaje());

        if (evento.urlDestino() != null
                && !evento.urlDestino().isBlank()) {

            mensaje.append(System.lineSeparator())
                    .append(System.lineSeparator())
                    .append("Ingresá a miAula para consultar más información.");
        }

        return mensaje.toString();
    }
}