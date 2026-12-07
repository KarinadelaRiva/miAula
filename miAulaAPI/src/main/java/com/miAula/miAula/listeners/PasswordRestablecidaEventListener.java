package com.miAula.miAula.listeners;

import com.miAula.miAula.events.PasswordRestablecidaEvent;
import com.miAula.miAula.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PasswordRestablecidaEventListener {

    private static final Logger logger = LoggerFactory.getLogger(PasswordRestablecidaEventListener.class);

    private final EmailService emailService;

    public PasswordRestablecidaEventListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void procesarPasswordRestablecida(PasswordRestablecidaEvent evento) {
        String mensaje = """
                Hola %s %s:

                Un administrador restableció la contraseña de tu cuenta de MiAula.

                Tus nuevas credenciales de acceso son:

                Usuario: %s
                Contraseña temporal: %s

                Te recomendamos cambiar esta contraseña desde la sección Perfil
                después de iniciar sesión.

                Recordá que tus credenciales son personales e intransferibles.
                """.formatted(
                evento.nombre(),
                evento.apellido(),
                evento.email(),
                evento.passwordTemporal()
        );

        try {
            emailService.enviar(
                    evento.email(),
                    "Restablecimiento de contraseña",
                    mensaje
            );
        } catch (RuntimeException e) {
            logger.error(
                    "No se pudo enviar el correo de restablecimiento al usuario ID {}",
                    evento.usuarioId()
            );
        }
    }
}
