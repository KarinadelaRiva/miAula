package com.miAula.miAula.listeners;

import com.miAula.miAula.events.UsuarioCreadoEvent;
import com.miAula.miAula.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class UsuarioCreadoEventListener {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    UsuarioCreadoEventListener.class
            );

    private final EmailService emailService;

    public UsuarioCreadoEventListener(
            EmailService emailService
    ) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void procesarUsuarioCreado(
            UsuarioCreadoEvent evento
    ) {

        String asunto = "Bienvenida y credenciales de acceso";

        String mensaje = """
                ¡Te damos la bienvenida a MiAula, %s %s!

                Tu usuario ha sido registrado correctamente
                en nuestro sistema de gestión de espacios
                y reservas académicas.

                Tus credenciales de acceso son:

                Usuario: %s
                Contraseña temporal: %s

                Por motivos de seguridad y confidencialidad,
                al ingresar por primera vez al sistema,
                te solicitamos que cambies tu contraseña
                desde la sección Perfil.

                Elegí una contraseña personal y segura
                que solamente vos conozcas.

                Recordá que tus credenciales son personales
                e intransferibles.

                ¡Gracias por formar parte de MiAula!
                """.formatted(
                evento.nombre(),
                evento.apellido(),
                evento.email(),
                evento.passwordTemporal()
        );

        try {

            emailService.enviar(
                    evento.email(),
                    asunto,
                    mensaje
            );

        } catch (RuntimeException e) {

            logger.error(
                    "No se pudo enviar el correo de bienvenida al usuario ID {}",
                    evento.usuarioId()
            );
        }
    }
}