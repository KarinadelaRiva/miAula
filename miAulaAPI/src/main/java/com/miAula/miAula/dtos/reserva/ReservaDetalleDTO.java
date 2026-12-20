package com.miAula.miAula.dtos.reserva;

import com.miAula.miAula.entities.enums.DiaSemana;
import com.miAula.miAula.entities.enums.EstadoSolicitud;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReservaDetalleDTO {

    private Long id;
    private Boolean activo;
    private DiaSemana diaDeLaSemana;
    private LocalDate fechaInicio;
    private LocalDate fechaFin;
    private LocalTime horaInicio;
    private LocalTime horaFin;
    private String comentario;

    private Long solicitudId;
    private EstadoSolicitud solicitudEstado;
    private LocalDateTime fechaHoraSolicitud;
    private String comentarioSolicitante;
    private String comentarioAdmin;

    private Long solicitanteId;
    private String solicitanteNombre;
    private String solicitanteEmail;

    private Long espacioId;
    private String espacioCodigo;
    private String espacioNombre;
    private Integer espacioCapacidad;
    private Integer espacioPiso;
    private Boolean espacioActivo;

    private Long comisionId;
    private String comisionCodigo;
    private String comisionNombre;
    private Integer cantidadEstudiantes;
    private String materiaNombre;
    private String carreraNombre;
    private Long profesorId;
    private String profesorNombre;

    private Long eventoId;
    private String eventoCodigo;
    private String eventoNombre;
    private String descripcionEvento;
    private Integer participantesMaximos;
    private Long organizadorId;
    private String organizadorNombre;
    private String organizadorEmail;

    private List<RecursoDTO> recursos;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecursoDTO {
        private Long recursoId;
        private String codigo;
        private String nombre;
        private String descripcion;
        private Integer cantidadReservada;
    }
}
