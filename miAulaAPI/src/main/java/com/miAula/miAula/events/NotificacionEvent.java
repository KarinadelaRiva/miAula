package com.miAula.miAula.events;

import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;

public record NotificacionEvent(
        Long destinatarioId,
        TipoNotificacion tipo,
        String titulo,
        String mensaje,
        TipoReferenciaNotificacion referenciaTipo,
        Long referenciaId,
        String urlDestino,
        String claveUnica
) {
}