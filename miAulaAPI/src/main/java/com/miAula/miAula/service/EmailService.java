package com.miAula.miAula.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger logger =
            LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void enviar(
            String destinatario,
            String asunto,
            String mensaje
    ) {
        try {
            SimpleMailMessage email = new SimpleMailMessage();

            email.setTo(destinatario);
            email.setSubject("MiAula: "+asunto);
            email.setText(mensaje);

            mailSender.send(email);

        } catch (MailException e) {
            /*
             * Si falla el correo, no debe fallar
             * la operación principal del sistema.
             */
            logger.error(
                    "No se pudo enviar el correo a {}: {}",
                    destinatario,
                    e.getMessage()
            );
        }
    }
}