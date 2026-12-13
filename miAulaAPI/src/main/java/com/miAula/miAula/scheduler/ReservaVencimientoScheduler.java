package com.miAula.miAula.scheduler;

import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import com.miAula.miAula.events.NotificacionEvent;
import com.miAula.miAula.repository.ReservaRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Component
public class ReservaVencimientoScheduler {

    private static final ZoneId ZONA_HORARIA =
            ZoneId.of("America/Argentina/Buenos_Aires");

    private static final DateTimeFormatter FORMATO_FECHA =
            DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ReservaRepository reservaRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ReservaVencimientoScheduler(
            ReservaRepository reservaRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.reservaRepository = reservaRepository;
        this.eventPublisher = eventPublisher;
    }

    @Scheduled(
            cron = "0/8 * * * * *", // se deja cada 8 seg para probar el sistema sino cron = "0 0 8 * * *",
            zone = "America/Argentina/Buenos_Aires"
    )
    @Transactional
    public void notificarReservasProximasAVencer() {

        LocalDateTime ahora = LocalDateTime.now(ZONA_HORARIA);

        LocalDate hoy = ahora.toLocalDate();
        LocalDate dentroDeSieteDias = hoy.plusDays(7);

        List<Reserva> reservas =
                reservaRepository
                        .findByActivoTrueAndDiaDeFinBetweenOrderByDiaDeFinAsc(
                                hoy,
                                dentroDeSieteDias
                        );

        for (Reserva reserva : reservas) {

            /*
             * Si termina hoy pero la hora de finalización
             * ya pasó, no corresponde enviar un recordatorio.
             */
            if (reserva.getDiaDeFin().isEqual(hoy)
                    && !reserva.getHoraDeFin()
                    .isAfter(ahora.toLocalTime())) {
                continue;
            }

            Usuario profesor = reserva.getSolicitante();

            if (profesor == null
                    || !Boolean.TRUE.equals(profesor.getActivo())) {
                continue;
            }

            publicarRecordatorio(reserva, profesor);
        }
    }

    private void publicarRecordatorio(
            Reserva reserva,
            Usuario profesor
    ) {

        String fechaFin =
                reserva.getDiaDeFin().format(FORMATO_FECHA);

        String titulo =
                "Reserva próxima a vencer";

        String mensaje =
                "Tu reserva para "
                        + descripcionDestino(reserva)
                        + " en el espacio "
                        + reserva.getEspacio().getNombre()
                        + " finaliza el "
                        + fechaFin
                        + ". Si necesitás renovarla o modificarla, "
                        + "podés gestionarlo desde miAula. "
                        + "Si no realizás ninguna acción, "
                        + "la reserva finalizará normalmente.";

        String claveUnica =
                "RESERVA_PROXIMA_A_VENCER:"
                        + reserva.getId()
                        + ":"
                        + reserva.getDiaDeFin()
                        + ":"
                        + profesor.getId();

        eventPublisher.publishEvent(
                new NotificacionEvent(
                        profesor.getId(),
                        TipoNotificacion.RESERVA_PROXIMA_A_VENCER,
                        titulo,
                        mensaje,
                        TipoReferenciaNotificacion.RESERVA,
                        reserva.getId(),
                        null,
                        claveUnica
                )
        );
    }

    private String descripcionDestino(Reserva reserva) {
        return reserva.getEvento() != null
                ? "el evento " + reserva.getEvento().getNombre()
                : "la comisión " + reserva.getComision().getNombre();
    }
}