package com.miAula.miAula.service;

import com.miAula.miAula.dtos.reserva.ReservaModificableDTO;
import com.miAula.miAula.dtos.reserva.ReservaCalendarioDTO;
import com.miAula.miAula.dtos.reserva.ReservaCreateDTO;
import com.miAula.miAula.dtos.reserva.ReservaDetalleDTO;
import com.miAula.miAula.entities.Comision;
import com.miAula.miAula.entities.Evento;
import com.miAula.miAula.entities.Espacio;
import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.Solicitud;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.DiaSemana;
import com.miAula.miAula.entities.tablas_intermedias.RecursoReserva;
import com.miAula.miAula.entities.tablas_intermedias.RecursoReservaId;
import com.miAula.miAula.entities.tablas_intermedias.RecursoSolicitud;
import com.miAula.miAula.exceptions.EntityValidationException;
import com.miAula.miAula.exceptions.ReservaSolapadaException;
import com.miAula.miAula.exceptions.ResourceNotFoundException;
import com.miAula.miAula.repository.ReservaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Objects;

import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import com.miAula.miAula.events.NotificacionEvent;
import org.springframework.context.ApplicationEventPublisher;

@Service
@Transactional(readOnly = true)
public class ReservaService {

    private final ReservaRepository reservaRepository;
    private final UsuarioService usuarioService;
    private final EspacioService espacioService;
    private final ComisionService comisionService;
    private final EventoService eventoService;
    private final RecursoService recursoService;
    private final ApplicationEventPublisher eventPublisher;

    public ReservaService(
            ReservaRepository reservaRepository,
            UsuarioService usuarioService,
            EspacioService espacioService,
            ComisionService comisionService,
            EventoService eventoService,
            RecursoService recursoService,
            ApplicationEventPublisher eventPublisher) {
        this.reservaRepository = reservaRepository;
        this.usuarioService = usuarioService;
        this.espacioService = espacioService;
        this.comisionService = comisionService;
        this.eventoService = eventoService;
        this.recursoService = recursoService;
        this.eventPublisher = eventPublisher;
    }

    public Reserva obtenerReserva(Long id) {
        return reservaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada con ID: " + id));
    }

    public ReservaDetalleDTO obtenerDetalle(Long id) {
        return reservaAReservaDetalleDTO(obtenerReserva(id), true);
    }

    public ReservaDetalleDTO obtenerDetalleDeUsuario(Long id, String email) {
        Reserva reserva = reservaRepository.findByIdAndSolicitante_Email(id, email)
                .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada con ID: " + id));
        return reservaAReservaDetalleDTO(reserva, false);
    }

    private ReservaDetalleDTO reservaAReservaDetalleDTO(Reserva reserva, boolean incluirComentarioAdmin) {
        Comision comision = reserva.getComision();
        Evento evento = reserva.getEvento();
        Espacio espacio = reserva.getEspacio();
        Usuario solicitante = reserva.getSolicitante();
        Solicitud solicitud = reserva.getSolicitud();
        Usuario profesor = comision == null ? null : comision.getProfesor();
        Usuario organizador = evento == null ? null : evento.getOrganizador();

        return ReservaDetalleDTO.builder()
                .id(reserva.getId())
                .activo(reserva.getActivo())
                .diaDeLaSemana(reserva.getDiaDeLaSemana())
                .fechaInicio(reserva.getDiaDeInicio())
                .fechaFin(reserva.getDiaDeFin())
                .horaInicio(reserva.getHoraDeInicio())
                .horaFin(reserva.getHoraDeFin())
                .comentario(reserva.getComentario())
                .solicitudId(solicitud == null ? null : solicitud.getId())
                .solicitudEstado(solicitud == null ? null : solicitud.getEstado())
                .fechaHoraSolicitud(solicitud == null ? null : solicitud.getFechaHoraSolicitud())
                .comentarioSolicitante(solicitud == null ? null : solicitud.getComentarioSolicitante())
                .comentarioAdmin(solicitud == null || !incluirComentarioAdmin
                        ? null : solicitud.getComentarioAdmin())
                .solicitanteId(solicitante.getId())
                .solicitanteNombre(solicitante.getNombre() + " " + solicitante.getApellido())
                .solicitanteEmail(solicitante.getEmail())
                .espacioId(espacio.getId())
                .espacioCodigo(espacio.getCodigo())
                .espacioNombre(espacio.getNombre())
                .espacioCapacidad(espacio.getCapacidad())
                .espacioPiso(espacio.getNroPiso())
                .espacioActivo(espacio.getActivo())
                .comisionId(comision == null ? null : comision.getId())
                .comisionCodigo(comision == null ? null : comision.getCodigo())
                .comisionNombre(comision == null ? null : comision.getNombre())
                .cantidadEstudiantes(comision == null ? null : comision.getCantidadEstudiantes())
                .materiaNombre(comision == null || comision.getMateria() == null
                        ? null : comision.getMateria().getNombre())
                .carreraNombre(comision == null || comision.getCarrera() == null
                        ? null : comision.getCarrera().getNombre())
                .profesorId(profesor == null ? null : profesor.getId())
                .profesorNombre(profesor == null ? null : profesor.getNombre() + " " + profesor.getApellido())
                .eventoId(evento == null ? null : evento.getId())
                .eventoCodigo(evento == null ? null : evento.getCodigo())
                .eventoNombre(evento == null ? null : evento.getNombre())
                .descripcionEvento(evento == null ? null : evento.getDescripcion())
                .participantesMaximos(evento == null ? null : evento.getParticipantesMaximos())
                .organizadorId(organizador == null ? null : organizador.getId())
                .organizadorNombre(organizador == null ? null
                        : organizador.getNombre() + " " + organizador.getApellido())
                .organizadorEmail(organizador == null ? null : organizador.getEmail())
                .recursos(reserva.getRecursos().stream()
                        .map(recursoReserva -> ReservaDetalleDTO.RecursoDTO.builder()
                                .recursoId(recursoReserva.getRecurso().getId())
                                .codigo(recursoReserva.getRecurso().getCodigo())
                                .nombre(recursoReserva.getRecurso().getNombre())
                                .descripcion(recursoReserva.getRecurso().getDescripcion())
                                .cantidadReservada(recursoReserva.getCantidadReservada())
                                .build())
                        .toList())
                .build();
    }

    public List<ReservaModificableDTO> obtenerModificables(Long solicitanteId) {
        return reservaRepository
                .findBySolicitante_IdAndActivoTrueAndDiaDeFinGreaterThanEqualOrderByDiaDeInicioAsc(
                        solicitanteId, LocalDate.now())
                .stream()
                .map(reserva -> ReservaModificableDTO.builder()
                        .id(reserva.getId())
                        .diaSemana(reserva.getDiaDeLaSemana())
                        .fechaInicio(reserva.getDiaDeInicio())
                        .fechaFin(reserva.getDiaDeFin())
                        .horaInicio(reserva.getHoraDeInicio())
                        .horaFin(reserva.getHoraDeFin())
                        .espacioId(reserva.getEspacio().getId())
                        .nombreEspacio(reserva.getEspacio().getNombre())
                        .comisionId(reserva.getComision() == null ? null : reserva.getComision().getId())
                        .nombreComision(reserva.getComision() == null ? null : reserva.getComision().getNombre())
                        .eventoId(reserva.getEvento() == null ? null : reserva.getEvento().getId())
                        .nombreEvento(reserva.getEvento() == null ? null : reserva.getEvento().getNombre())
                        .recursos(reserva.getRecursos().stream()
                                .map(recurso -> ReservaModificableDTO.RecursoDTO.builder()
                                        .recursoId(recurso.getRecurso().getId())
                                        .cantidad(recurso.getCantidadReservada())
                                        .build())
                                .toList())
                        .build())
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasDeUsuario(String email) {
        return reservaRepository.findBySolicitante_EmailAndActivoTrue(email).stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasParaCalendario() {
        return reservaRepository.findByActivoTrue().stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    private ReservaCalendarioDTO reservaAReservaCalendarioDTO(Reserva reserva) {
        Comision comision = reserva.getComision();
        Evento evento = reserva.getEvento();
        return ReservaCalendarioDTO.builder()
                .id(reserva.getId())
                .activo(reserva.getActivo())
                .dia(reserva.getDiaDeLaSemana().name())
                .fechaInicio(reserva.getDiaDeInicio())
                .fechaFin(reserva.getDiaDeFin())
                .horaInicio(reserva.getHoraDeInicio())
                .horaFin(reserva.getHoraDeFin())
                .comisionId(comision == null ? null : comision.getId())
                .eventoId(evento == null ? null : evento.getId())
                .aulaId(reserva.getEspacio().getId())
                .comisionNombre(comision == null ? null : comision.getNombre())
                .eventoNombre(evento == null ? null : evento.getNombre())
                .materiaNombre(comision == null ? null : comision.getMateria().getNombre())
                .carreraId(comision == null ? null : comision.getCarrera().getId())
                .carreraNombre(comision == null ? null : comision.getCarrera().getNombre())
                .profesorId(comision == null ? null : comision.getProfesor().getId())
                .profesorNombre(comision == null ? null : comision.getProfesor().getNombre()
                        + " " + comision.getProfesor().getApellido())
                .responsableNombre(reserva.getSolicitante().getNombre()
                        + " " + reserva.getSolicitante().getApellido())
                .espacioNombre(reserva.getEspacio().getNombre())
                .capacidad(reserva.getEspacio().getCapacidad())
                .build();
    }

    public List<ReservaCalendarioDTO> obtenerReservasActivas() {
        LocalDateTime ahora = LocalDateTime.now();
        return reservaRepository.findActivasDesde(ahora.toLocalDate(), ahora.toLocalTime()).stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasInactivas() {
        return reservaRepository.findByActivoFalse().stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasInactivasDeUsuario(String email) {
        return reservaRepository.findBySolicitante_EmailAndActivoFalse(email).stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasTerminadas() {
        LocalDateTime ahora = LocalDateTime.now();
        return reservaRepository.findTerminadasAntesDe(ahora.toLocalDate(), ahora.toLocalTime()).stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasActivasDeUsuario(String email) {
        LocalDateTime ahora = LocalDateTime.now();
        return reservaRepository.findActivasDesdeDeUsuario(
                        email, ahora.toLocalDate(), ahora.toLocalTime()).stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    public List<ReservaCalendarioDTO> obtenerReservasTerminadasDeUsuario(String email) {
        LocalDateTime ahora = LocalDateTime.now();
        return reservaRepository.findTerminadasAntesDeDeUsuario(
                        email, ahora.toLocalDate(), ahora.toLocalTime()).stream()
                .map(this::reservaAReservaCalendarioDTO)
                .toList();
    }

    @Transactional
    public ReservaCalendarioDTO crearDirectamente(ReservaCreateDTO dto) {
        validarDatosReservaDirecta(dto);

        Espacio espacio = espacioService.obtenerPorId(dto.getEspacioId());
        Comision comision = null;
        Evento evento = null;
        Usuario responsable;
        if (dto.getEventoId() != null) {
            evento = eventoService.obtenerPorId(dto.getEventoId());
            if (!Boolean.TRUE.equals(evento.getActivo())) {
                throw new EntityValidationException("No se puede utilizar un evento inactivo.");
            }
            responsable = evento.getOrganizador();
            if (responsable == null || !Boolean.TRUE.equals(responsable.getActivo())) {
                throw new EntityValidationException("El organizador del evento no está activo.");
            }
            validarEspacioYEvento(espacio, evento);
        } else {
            responsable = usuarioService.obtenerPorId(dto.getProfesorId());
            if (!Boolean.TRUE.equals(responsable.getActivo())
                    || responsable.getAuthorities().stream()
                    .noneMatch(authority -> "ROLE_PROFESOR".equals(authority.getAuthority()))) {
                throw new EntityValidationException("El usuario seleccionado no es un profesor activo.");
            }
            comision = comisionService.obtenerComisionPorId(dto.getComisionId());
            validarEspacioYComision(espacio, comision);
            if (comision.getProfesor() == null
                    || !Objects.equals(comision.getProfesor().getId(), responsable.getId())) {
                throw new EntityValidationException(
                        "El profesor seleccionado no es el profesor asignado a la comisión.");
            }
        }

        Solicitud datosReserva = Solicitud.builder()
                .solicitante(responsable)
                .espacio(espacio)
                .comision(comision)
                .evento(evento)
                .diaDeLaSemana(dto.getDiaSemana())
                .diaDeInicio(dto.getFechaInicio())
                .diaDeFin(dto.getFechaFin())
                .horaDeInicio(dto.getHoraInicio())
                .horaDeFin(dto.getHoraFin())
                .build();

        validarDisponibilidad(datosReserva, null);
        recursoService.agregarRecursosASolicitud(datosReserva, dto.getRecursos());

        Reserva reserva = Reserva.builder()
                .diaDeLaSemana(dto.getDiaSemana())
                .diaDeInicio(dto.getFechaInicio())
                .diaDeFin(dto.getFechaFin())
                .horaDeInicio(dto.getHoraInicio())
                .horaDeFin(dto.getHoraFin())
                .solicitante(responsable)
                .espacio(espacio)
                .comision(comision)
                .evento(evento)
                .comentario(dto.getComentario())
                .build();

        for (RecursoSolicitud recursoSolicitud : datosReserva.getRecursos()) {
            reserva.getRecursos().add(RecursoReserva.builder()
                    .id(new RecursoReservaId(recursoSolicitud.getRecurso().getId(), null))
                    .recurso(recursoSolicitud.getRecurso())
                    .reserva(reserva)
                    .cantidadReservada(recursoSolicitud.getCantidadSolicitada())
                    .build());
        }

        Reserva guardada = reservaRepository.save(reserva);

        notificarReservaAsignada(guardada);

        return reservaAReservaCalendarioDTO(guardada);
    }

    private void validarDatosReservaDirecta(ReservaCreateDTO dto) {
        if (dto == null || dto.getEspacioId() == null
                || dto.getDiaSemana() == null || dto.getFechaInicio() == null || dto.getFechaFin() == null
                || dto.getHoraInicio() == null || dto.getHoraFin() == null) {
            throw new EntityValidationException("Faltan datos obligatorios para crear la reserva.");
        }
        boolean reservaDeEvento = dto.getEventoId() != null;
        if (reservaDeEvento
                ? dto.getProfesorId() != null || dto.getComisionId() != null
                : dto.getProfesorId() == null || dto.getComisionId() == null) {
            throw new EntityValidationException(
                    "Debe seleccionar un evento o una comisión con su profesor, pero no ambos.");
        }
        if (dto.getFechaInicio().isBefore(LocalDate.now())) {
            throw new EntityValidationException("La fecha de inicio no puede ser anterior a hoy.");
        }
        if (dto.getFechaFin().isBefore(dto.getFechaInicio())) {
            throw new EntityValidationException("La fecha de fin no puede ser anterior a la de inicio.");
        }
        if (!incluyeDiaSemana(dto.getFechaInicio(), dto.getFechaFin(), dto.getDiaSemana())) {
            throw new EntityValidationException("El rango de fechas no incluye el día de la semana seleccionado.");
        }
        if (!dto.getHoraFin().isAfter(dto.getHoraInicio())) {
            throw new EntityValidationException("La hora de fin debe ser posterior a la de inicio.");
        }
        if (!estaEnHorarioLaboral(dto.getHoraInicio()) || !estaEnHorarioLaboral(dto.getHoraFin())) {
            throw new EntityValidationException(
                    "Las horas deben estar entre las 07:00 y las 22:00.");
        }
    }

    private boolean estaEnHorarioLaboral(LocalTime hora) {
        return !hora.isBefore(LocalTime.of(7, 0)) && !hora.isAfter(LocalTime.of(22, 0));
    }

    private boolean incluyeDiaSemana(LocalDate inicio, LocalDate fin, DiaSemana diaSemana) {
        int diaInicio = inicio.getDayOfWeek().getValue();
        int diaObjetivo = diaSemana.ordinal() + 1;
        int diasHastaDiaObjetivo = Math.floorMod(diaObjetivo - diaInicio, 7);
        return !inicio.plusDays(diasHastaDiaObjetivo).isAfter(fin);
    }

    private void validarEspacioYComision(Espacio espacio, Comision comision) {
        if (Boolean.FALSE.equals(espacio.getActivo())) {
            throw new EntityValidationException("No se puede utilizar un espacio inactivo.");
        }
        if (Boolean.FALSE.equals(comision.getActivo())) {
            throw new EntityValidationException("No se puede utilizar una comisión inactiva.");
        }
        if (espacio.getCapacidad() < comision.getCantidadEstudiantes()) {
            throw new EntityValidationException(
                    "La cantidad de estudiantes no puede ser mayor a la capacidad del espacio seleccionado.");
        }
    }

    private void validarEspacioYEvento(Espacio espacio, Evento evento) {
        if (Boolean.FALSE.equals(espacio.getActivo())) {
            throw new EntityValidationException("No se puede utilizar un espacio inactivo.");
        }
        if (espacio.getCapacidad() < evento.getParticipantesMaximos()) {
            throw new EntityValidationException(
                    "La cantidad de participantes no puede ser mayor a la capacidad del espacio seleccionado.");
        }
    }

    @Transactional
    public void desactivarReserva(Long id) {
        Reserva reserva = obtenerReserva(id);
        desactivarReserva(reserva);
    }

    @Transactional
    public void desactivarReserva(Long id, String emailSolicitante) {
        Reserva reserva = reservaRepository.findByIdAndSolicitante_Email(id, emailSolicitante)
                .orElseThrow(() -> new ResourceNotFoundException("Reserva no encontrada con ID: " + id));
        desactivarReserva(reserva);
    }

    private void desactivarReserva(Reserva reserva) {
        reserva.setActivo(false);

        Reserva guardada = reservaRepository.save(reserva);

        if (esFinalizacionAnticipada(guardada)) {
            notificarFinalizacionAnticipada(guardada);
        }
    }

    @Transactional
    public Reserva generarDesdeSolicitud(Solicitud solicitud) {
        validarDisponibilidad(solicitud, null);
        return crearDesdeSolicitud(solicitud);
    }

    private Reserva crearDesdeSolicitud(Solicitud solicitud) {
        Reserva reserva = Reserva.builder()
                .diaDeLaSemana(solicitud.getDiaDeLaSemana())
                .diaDeInicio(solicitud.getDiaDeInicio())
                .diaDeFin(solicitud.getDiaDeFin())
                .horaDeInicio(solicitud.getHoraDeInicio())
                .horaDeFin(solicitud.getHoraDeFin())
                .solicitud(solicitud)
                .solicitante(solicitud.getSolicitante())
                .espacio(solicitud.getEspacio())
                .comision(solicitud.getComision())
                .evento(solicitud.getEvento())
                .build();

        agregarRecursos(reserva, solicitud);
        return reservaRepository.save(reserva);
    }

    @Transactional
    public Reserva modificarDesdeSolicitud(Solicitud solicitud) {
        Reserva reservaOriginal = solicitud.getReservaOriginal();
        if (reservaOriginal == null) {
            throw new EntityValidationException("La solicitud no tiene una reserva original.");
        }
        if (!Boolean.TRUE.equals(reservaOriginal.getActivo())) {
            throw new ResourceNotFoundException("La reserva original está inactiva.");
        }
        if (!Objects.equals(reservaOriginal.getSolicitante().getId(), solicitud.getSolicitante().getId())) {
            throw new EntityValidationException("La reserva original no pertenece al solicitante.");
        }
        if (reservaOriginal.getDiaDeFin().isBefore(LocalDate.now())) {
            throw new EntityValidationException("No se pueden modificar reservas pasadas.");
        }
        validarDisponibilidad(solicitud, reservaOriginal.getId());
        LocalDate finAnteriorAlCambio = solicitud.getDiaDeInicio().minusDays(1);
        if (solicitud.getDiaDeInicio().isAfter(reservaOriginal.getDiaDeInicio())
                && finAnteriorAlCambio.isBefore(reservaOriginal.getDiaDeFin())) {
            reservaOriginal.setDiaDeFin(finAnteriorAlCambio);
        }
        reservaOriginal.setActivo(false);
        reservaRepository.save(reservaOriginal);

        return crearDesdeSolicitud(solicitud);
    }

    private void agregarRecursos(Reserva reserva, Solicitud solicitud) {
        for (RecursoSolicitud recursoSolicitud : solicitud.getRecursos()) {
            reserva.getRecursos().add(RecursoReserva.builder()
                    .id(new RecursoReservaId(recursoSolicitud.getRecurso().getId(), null))
                    .recurso(recursoSolicitud.getRecurso())
                    .reserva(reserva)
                    .cantidadReservada(recursoSolicitud.getCantidadSolicitada())
                    .build());
        }
    }

    private void validarDisponibilidad(Solicitud solicitud, Long reservaExcluidaId) {
        DiaSemana dia = solicitud.getDiaDeLaSemana();
        LocalDate inicio = solicitud.getDiaDeInicio();
        LocalDate fin = solicitud.getDiaDeFin();

        boolean solapada = reservaRepository
                .findByEspacio_IdAndDiaDeLaSemanaAndActivoTrue(solicitud.getEspacio().getId(), dia)
                .stream()
                .filter(reserva -> !Objects.equals(reserva.getId(), reservaExcluidaId))
                .anyMatch(reserva ->
                        !inicio.isAfter(reserva.getDiaDeFin())
                                && !fin.isBefore(reserva.getDiaDeInicio())
                                && solicitud.getHoraDeInicio().isBefore(reserva.getHoraDeFin())
                                && solicitud.getHoraDeFin().isAfter(reserva.getHoraDeInicio()));

        if (solapada) {
            throw new ReservaSolapadaException("El espacio ya está reservado en el día y horario solicitado.");
        }
    }

    private void notificarReservaAsignada(Reserva reserva) {

        Usuario profesor = reserva.getSolicitante();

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

        String claveUnica =
                "RESERVA_ASIGNADA:"
                        + reserva.getId()
                        + ":"
                        + profesor.getId();

        eventPublisher.publishEvent(
                new NotificacionEvent(
                        profesor.getId(),
                        TipoNotificacion.RESERVA_ASIGNADA,
                        titulo,
                        mensaje,
                        TipoReferenciaNotificacion.RESERVA,
                        reserva.getId(),
                        null,
                        claveUnica
                )
        );
    }

    private boolean esFinalizacionAnticipada(Reserva reserva) {

        LocalDateTime ahora = LocalDateTime.now();

        if (reserva.getDiaDeFin().isAfter(ahora.toLocalDate())) {
            return true;
        }

        return reserva.getDiaDeFin().isEqual(ahora.toLocalDate())
                && reserva.getHoraDeFin().isAfter(ahora.toLocalTime());
    }

    private void notificarFinalizacionAnticipada(Reserva reserva) {

        Usuario profesor = reserva.getSolicitante();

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

        String claveUnica =
                "RESERVA_FINALIZADA_ANTICIPADAMENTE:"
                        + reserva.getId()
                        + ":"
                        + profesor.getId();

        eventPublisher.publishEvent(
                new NotificacionEvent(
                        profesor.getId(),
                        TipoNotificacion.RESERVA_FINALIZADA_ANTICIPADAMENTE,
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
