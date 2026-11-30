package com.miAula.miAula.dtos.notificacion;

import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificacionResponseDTO {

    private Long id;

    private TipoNotificacion tipo;

    private String titulo;

    private String mensaje;

    private LocalDateTime fechaCreacion;

    private Boolean leida;

    private LocalDateTime fechaLectura;

    private TipoReferenciaNotificacion referenciaTipo;

    private Long referenciaId;

    private String urlDestino;
}