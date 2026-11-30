package com.miAula.miAula.entities;

import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "notificaciones",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_notificacion_clave_unica",
                        columnNames = "clave_unica"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notificacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "destinatario_id", nullable = false)
    private Usuario destinatario;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 60)
    private TipoNotificacion tipo;

    @Column(nullable = false, length = 150)
    private String titulo;

    @Column(nullable = false, length = 1000)
    private String mensaje;

    @Column(nullable = false)
    @Builder.Default
    private LocalDateTime fechaCreacion = LocalDateTime.now();

    @Column(nullable = false)
    @Builder.Default
    private Boolean leida = false;

    private LocalDateTime fechaLectura;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private TipoReferenciaNotificacion referenciaTipo;

    private Long referenciaId;

    @Column(length = 255)
    private String urlDestino;

    @Column(name = "clave_unica", length = 150)
    private String claveUnica;

    @PrePersist
    private void prePersist() {
        if (fechaCreacion == null) {
            fechaCreacion = LocalDateTime.now();
        }

        if (leida == null) {
            leida = false;
        }
    }
}