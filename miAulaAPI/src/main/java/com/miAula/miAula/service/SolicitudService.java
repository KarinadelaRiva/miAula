package com.miAula.miAula.service;

import com.miAula.miAula.dtos.solicitud.SolicitudCreateDTO;
import com.miAula.miAula.dtos.solicitud.RecursoSolicitudResponseDTO;
import com.miAula.miAula.dtos.solicitud.SolicitudResponseDTO;
import com.miAula.miAula.entities.Comision;
import com.miAula.miAula.entities.Espacio;
import com.miAula.miAula.entities.Evento;
import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.Solicitud;
import com.miAula.miAula.entities.tablas_intermedias.RecursoSolicitud;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.DiaSemana;
import com.miAula.miAula.entities.enums.EstadoSolicitud;
import com.miAula.miAula.exceptions.EntityValidationException;
import com.miAula.miAula.exceptions.ResourceNotFoundException;
import com.miAula.miAula.repository.SolicitudRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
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
public class SolicitudService {

    private final SolicitudRepository solicitudRepository;
    private final ReservaService reservaService;
    private final UsuarioService usuarioService;
    private final EspacioService espacioService;
    private final ComisionService comisionService;
    private final EventoService eventoService;
    private final RecursoService recursoService;
    private final ApplicationEventPublisher eventPublisher;


    public SolicitudService(
            SolicitudRepository solicitudRepository,
            ReservaService reservaService,
            UsuarioService usuarioService,
            EspacioService espacioService,
            ComisionService comisionService,
            EventoService eventoService,
            RecursoService recursoService,
            ApplicationEventPublisher eventPublisher) {
        this.solicitudRepository = solicitudRepository;
        this.reservaService = reservaService;
        this.usuarioService = usuarioService;
        this.espacioService = espacioService;
        this.comisionService = comisionService;
        this.eventoService = eventoService;
        this.recursoService = recursoService;
        this.eventPublisher = eventPublisher;
    }

    public Solicitud solicitudDTOtoSolicitud(SolicitudCreateDTO dto) {
        validarDatos(dto);
        if (dto.getSolicitanteId() == null) {
            throw new EntityValidationException("Debe especificar quién realiza la solicitud.");
        }

        Usuario solicitante = usuarioService.obtenerPorId(dto.getSolicitanteId());
        Espacio espacio = espacioService.obtenerPorId(dto.getNuevoEspacioId());
        Reserva reservaOriginal = dto.getReservaOriginalId() == null
                ? null
                : reservaService.obtenerReserva(dto.getReservaOriginalId());
        Comision comision = null;
        Evento evento = null;
        if (dto.getEventoId() != null) {
            evento = eventoService.obtenerPorId(dto.getEventoId());
            if (!Boolean.TRUE.equals(evento.getActivo())) {
                throw new EntityValidationException("No se puede solicitar una reserva para un evento inactivo.");
            }
            if (evento.getOrganizador() == null
                    || !Boolean.TRUE.equals(evento.getOrganizador().getActivo())) {
                throw new EntityValidationException("El organizador del evento no está activo.");
            }
            if (!Objects.equals(evento.getOrganizador().getId(), solicitante.getId())) {
                throw new EntityValidationException(
                        "Solo la persona organizadora puede solicitar una reserva para el evento.");
            }
            validarEspacioYEvento(espacio, evento);
        } else {
            comision = comisionService.obtenerComisionPorId(dto.getComisionId());
            validarEspacioYComision(espacio, comision);
        }
        if (reservaOriginal != null) {
            Evento eventoOriginal = reservaOriginal.getEvento();
            if (eventoOriginal != null
                    && (evento == null || !Objects.equals(eventoOriginal.getId(), evento.getId()))) {
                throw new EntityValidationException(
                        "La solicitud debe conservar el evento de la reserva original.");
            }
            if (eventoOriginal == null && evento != null) {
                throw new EntityValidationException(
                        "No se puede cambiar una reserva de comisión por una reserva de evento.");
            }
        }

        return Solicitud.builder()
                .solicitante(solicitante)
                .espacio(espacio)
                .comision(comision)
                .evento(evento)
                .reservaOriginal(reservaOriginal)
                .diaDeLaSemana(dto.getDiaSemana() == null
                        ? convertirDiaSemana(dto.getFechaInicio().getDayOfWeek())
                        : dto.getDiaSemana())
                .diaDeInicio(dto.getFechaInicio())
                .diaDeFin(dto.getFechaFin())
                .horaDeInicio(dto.getHoraInicio())
                .horaDeFin(dto.getHoraFin())
                .fechaHoraSolicitud(LocalDateTime.now())
                .estado(EstadoSolicitud.PENDIENTE)
                .comentarioSolicitante(dto.getComentarioSolicitante())
                .build();
    }

    public SolicitudResponseDTO solicitudToSolicitudResponseDTO(Solicitud solicitud) {
        Usuario solicitante = solicitud.getSolicitante();
        Comision comision = solicitud.getComision();

        return SolicitudResponseDTO.builder()
                .id(solicitud.getId())
                .nombreSolicitante(solicitante == null
                        ? null
                        : solicitante.getNombre() + " " + solicitante.getApellido())
                .reservaOriginalId(solicitud.getReservaOriginal() == null
                        ? null
                        : solicitud.getReservaOriginal().getId())
                .nombreNuevoEspacio(solicitud.getEspacio() == null ? null : solicitud.getEspacio().getNombre())
                .estado(solicitud.getEstado())
                .fechaInicio(solicitud.getDiaDeInicio())
                .fechaFin(solicitud.getDiaDeFin())
                .diaSemana(solicitud.getDiaDeLaSemana())
                .horaInicio(solicitud.getHoraDeInicio())
                .horaFin(solicitud.getHoraDeFin())
                .comentarioEstado(solicitud.getComentarioAdmin())
                .comentarioSolicitante(solicitud.getComentarioSolicitante())
                .fechaHoraSolicitud(solicitud.getFechaHoraSolicitud())
                .nombreComision(comision == null ? null : comision.getNombre())
                .nombreEvento(solicitud.getEvento() == null ? null : solicitud.getEvento().getNombre())
                .nombreMateria(comision == null || comision.getMateria() == null
                        ? null
                        : comision.getMateria().getNombre())
                .recursos(solicitud.getRecursos().stream()
                        .map(this::recursoSolicitudToResponseDTO)
                        .toList())
                .build();
    }

    private RecursoSolicitudResponseDTO recursoSolicitudToResponseDTO(RecursoSolicitud recursoSolicitud) {
        return RecursoSolicitudResponseDTO.builder()
                .recursoId(recursoSolicitud.getRecurso().getId())
                .nombre(recursoSolicitud.getRecurso().getNombre())
                .cantidad(recursoSolicitud.getCantidadSolicitada())
                .build();
    }

    public List<SolicitudResponseDTO> listarSolicitudesDTO() {
        return listaSolicitudesASolicitudesResponseDTO(solicitudRepository.findAll());
    }

    public List<SolicitudResponseDTO> listaSolicitudesASolicitudesResponseDTO(List<Solicitud> solicitudes) {
        return solicitudes.stream().map(this::solicitudToSolicitudResponseDTO).toList();
    }

    @Transactional
    public Solicitud guardarDTO(SolicitudCreateDTO dto) {
        validarDatos(dto);
        if (dto.getReservaOriginalId() == null) {
            return solicitarNuevaReservaDTO(dto.getSolicitanteId(), dto);
        }
        return solicitarModificacionPorIdReservaDTO(dto.getSolicitanteId(), dto);
    }

    @Transactional
    public Solicitud solicitarNuevaReservaDTO(Long idSolicitante, SolicitudCreateDTO dto) {
        if (dto.getReservaOriginalId() != null) {
            throw new EntityValidationException("Una nueva reserva no puede incluir una reserva original.");
        }
        dto.setSolicitanteId(idSolicitante);
        Solicitud solicitud = solicitudDTOtoSolicitud(dto);
        validarSolicitanteDeSolicitud(solicitud);
        recursoService.agregarRecursosASolicitud(solicitud, dto.getRecursos());
        Solicitud guardada = solicitudRepository.save(solicitud);

        notificarAdministradoresNuevaSolicitud(guardada, false);

        return guardada;
    }

    @Transactional
    public Solicitud solicitarModificacionPorIdReservaDTO(Long idSolicitante, SolicitudCreateDTO dto) {
        if (dto.getReservaOriginalId() == null) {
            throw new EntityValidationException("Debe especificar la reserva que desea modificar.");
        }

        dto.setSolicitanteId(idSolicitante);
        Solicitud solicitud = solicitudDTOtoSolicitud(dto);
        Reserva reservaOriginal = solicitud.getReservaOriginal();
        if (!Objects.equals(reservaOriginal.getSolicitante().getId(), idSolicitante)) {
            throw new EntityValidationException("No tiene permiso para modificar esta reserva.");
        }
        if (!Boolean.TRUE.equals(reservaOriginal.getActivo())
                || reservaOriginal.getDiaDeFin().isBefore(LocalDate.now())) {
            throw new EntityValidationException("Solo se pueden modificar reservas actuales o futuras.");
        }
        if (solicitudRepository.existsByReservaOriginal_IdAndEstadoAndActivoTrue(
                reservaOriginal.getId(), EstadoSolicitud.PENDIENTE)) {
            throw new EntityValidationException(
                    "Ya existe una solicitud pendiente para modificar esta reserva.");
        }
        validarSolicitanteDeSolicitud(solicitud);
        recursoService.agregarRecursosASolicitud(solicitud, dto.getRecursos());
        Solicitud guardada = solicitudRepository.save(solicitud);

        notificarAdministradoresNuevaSolicitud(guardada, true);

        return guardada;
    }

    @Transactional
    public void eliminar(Long id) {
        Solicitud solicitud = obtenerPorId(id);
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE) {
            throw new EntityValidationException("Solo se pueden eliminar solicitudes pendientes.");
        }
        solicitudRepository.delete(solicitud);
    }

    @Transactional
    public void validarAntesDeAprobar(Long id) {
        Solicitud solicitud = obtenerPorId(id);
        validarPuedeAprobar(solicitud);
    }

    @Transactional
    public Solicitud aprobar(Long id) {
        return aprobar(id, null);
    }

    
    private void validarPuedeAprobar(Solicitud solicitud) {
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE) {
            throw new EntityValidationException("Solo se pueden aprobar solicitudes pendientes.");
        }

        validarEntidadesActivasParaAprobacion(solicitud);
        recursoService.validarDisponibilidadDeSolicitud(solicitud);
    }

    private void validarEntidadesActivasParaAprobacion(Solicitud solicitud) {
        if (solicitud.getEspacio() == null
                || !Boolean.TRUE.equals(solicitud.getEspacio().getActivo())) {
            throw new EntityValidationException(
                    "No se puede aprobar la solicitud porque el espacio solicitado ya no está activo.");
        }

        if (solicitud.getSolicitante() == null
                || !Boolean.TRUE.equals(solicitud.getSolicitante().getActivo())) {
            throw new EntityValidationException(
                    "No se puede aprobar la solicitud porque el usuario solicitante ya no está activo.");
        }

        Comision comision = solicitud.getComision();
        Evento evento = solicitud.getEvento();
        if (comision == null && evento == null) {
            throw new EntityValidationException(
                    "No se puede aprobar la solicitud porque no está asociada a una comisión o evento.");
        }
        if (comision != null && !Boolean.TRUE.equals(comision.getActivo())) {
            throw new EntityValidationException(
                    "No se puede aprobar la solicitud porque la comisión asociada ya no está activa.");
        }
        if (evento != null) {
            if (!Boolean.TRUE.equals(evento.getActivo())) {
                throw new EntityValidationException(
                        "No se puede aprobar la solicitud porque el evento asociado ya no está activo.");
            }
            if (solicitud.getEspacio().getCapacidad() < evento.getParticipantesMaximos()) {
                throw new EntityValidationException(
                        "No se puede aprobar la solicitud porque el espacio ya no tiene capacidad suficiente para el evento.");
            }
        }
    }

    @Transactional
    public Solicitud aprobar(Long id, String comentario) {
        Solicitud solicitud = obtenerPorId(id);
        validarPuedeAprobar(solicitud);

        if (solicitud.getReservaOriginal() == null) {
            reservaService.generarDesdeSolicitud(solicitud);
        } else {
            reservaService.modificarDesdeSolicitud(solicitud);
        }

        solicitud.setEstado(EstadoSolicitud.ACEPTADA);
        solicitud.setComentarioAdmin(null);

        Solicitud guardada = solicitudRepository.save(solicitud);

        notificarSolicitanteCambioEstado(guardada);
        
        return guardada;
    }

    @Transactional
    public Solicitud rechazar(Long id, String comentario) {

        Solicitud solicitud = obtenerPorId(id);

        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE) {
            throw new EntityValidationException(
                    "Solo se pueden rechazar solicitudes pendientes."
            );
        }

        solicitud.setEstado(EstadoSolicitud.RECHAZADA);
        solicitud.setComentarioAdmin(comentario);

        Solicitud guardada = solicitudRepository.save(solicitud);

        notificarSolicitanteCambioEstado(guardada);

        return guardada;
    }

    @Transactional
    public Solicitud aprobar(
            Long id,
            String comentario,
            Long administradorId
    ) {
        Solicitud solicitud = aprobar(id, comentario);

        notificarAdministradoresSolicitudGestionada(
                solicitud,
                administradorId
        );

        return solicitud;
    }

    @Transactional
    public Solicitud rechazar(
            Long id,
            String comentario,
            Long administradorId
    ) {
        Solicitud solicitud = rechazar(id, comentario);

        notificarAdministradoresSolicitudGestionada(
                solicitud,
                administradorId
        );

        return solicitud;
    }

    @Transactional
    public Solicitud actualizarComentarioAdmin(Long id, String comentario) {
        Solicitud solicitud = obtenerPorId(id);
        solicitud.setComentarioAdmin(comentario);
        return solicitudRepository.save(solicitud);
    }

    public Page<SolicitudResponseDTO> obtenerTodasPaginadasDTO(Pageable pageable) {
        return solicitudRepository.findAll(pageable).map(this::solicitudToSolicitudResponseDTO);
    }

    public Solicitud obtenerPorId(Long id) {
        return solicitudRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Solicitud no encontrada con ID: " + id));
    }

    public SolicitudResponseDTO obtenerPorIdDTO(Long id) {
        return solicitudToSolicitudResponseDTO(obtenerPorId(id));
    }

    public SolicitudResponseDTO obtenerPorIdDTO(Long id, Long solicitanteId) {
        Solicitud solicitud = obtenerPorId(id);
        if (!Objects.equals(solicitud.getSolicitante().getId(), solicitanteId)) {
            throw new ResourceNotFoundException("Solicitud no encontrada con ID: " + id);
        }
        return solicitudToSolicitudResponseDTO(solicitud);
    }

    public List<SolicitudResponseDTO> obtenerPorUsuarioDTO(Long usuarioId) {
        return listaSolicitudesASolicitudesResponseDTO(solicitudRepository.findBySolicitante_Id(usuarioId));
    }

    public Page<SolicitudResponseDTO> obtenerHistorialPorUsuarioDTO(Long usuarioId, Pageable pageable) {
        return solicitudRepository.findBySolicitante_Id(usuarioId, pageable)
                .map(this::solicitudToSolicitudResponseDTO);
    }

    public List<SolicitudResponseDTO> obtenerPorEstadoDTO(EstadoSolicitud estado) {
        return listaSolicitudesASolicitudesResponseDTO(solicitudRepository.findByEstado(estado));
    }

    public Page<SolicitudResponseDTO> obtenerSolicitudesPendientesDTO(Pageable pageable) {
        return solicitudRepository.findByEstado(EstadoSolicitud.PENDIENTE, pageable)
                .map(this::solicitudToSolicitudResponseDTO);
    }

    public List<SolicitudResponseDTO> obtenerPorEstadoYUsuarioDTO(EstadoSolicitud estado, Long usuarioId) {
        return listaSolicitudesASolicitudesResponseDTO(
                solicitudRepository.findByEstadoAndSolicitante_Id(estado, usuarioId));
    }

    public List<SolicitudResponseDTO> obtenerTodasOrdenadasPorFechaHoraSolicitudDescDTO() {
        return listaSolicitudesASolicitudesResponseDTO(
                solicitudRepository.findAllByOrderByFechaHoraSolicitudDesc());
    }

    @Transactional
    public SolicitudResponseDTO cancelarSolicitud(Long idSolicitud, Long idUsuarioSolicitante) {
        Solicitud solicitud = obtenerPorId(idSolicitud);
        if (!Objects.equals(solicitud.getSolicitante().getId(), idUsuarioSolicitante)) {
            throw new EntityValidationException("No tiene permiso para cancelar esta solicitud.");
        }
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE) {
            throw new EntityValidationException("Solo se pueden cancelar solicitudes pendientes.");
        }

        solicitud.setEstado(EstadoSolicitud.CANCELADA);
        solicitud.setComentarioAdmin("Cancelada por el solicitante.");
        return solicitudToSolicitudResponseDTO(solicitudRepository.save(solicitud));
    }

    private void validarDatos(SolicitudCreateDTO dto) {
        if (dto == null
                || dto.getFechaInicio() == null
                || dto.getFechaFin() == null
                || dto.getHoraInicio() == null
                || dto.getHoraFin() == null
                || dto.getNuevoEspacioId() == null) {
            throw new EntityValidationException("Faltan datos obligatorios para crear la solicitud.");
        }
        if ((dto.getEventoId() == null) == (dto.getComisionId() == null)) {
            throw new EntityValidationException(
                    "Debe seleccionar una comisión o un evento para la solicitud.");
        }
        if (dto.getFechaInicio().isBefore(LocalDate.now())) {
            throw new EntityValidationException("La fecha de inicio no puede ser anterior a hoy.");
        }
        if (dto.getFechaFin().isBefore(dto.getFechaInicio())) {
            throw new EntityValidationException("La fecha de fin no puede ser anterior a la de inicio.");
        }
        DiaSemana diaSolicitado = dto.getDiaSemana() == null
                ? convertirDiaSemana(dto.getFechaInicio().getDayOfWeek())
                : dto.getDiaSemana();
        if (!incluyeDiaSemana(dto.getFechaInicio(), dto.getFechaFin(), diaSolicitado)) {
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
            throw new EntityValidationException("No se puede solicitar un espacio inactivo.");
        }
        if (Boolean.FALSE.equals(comision.getActivo())) {
            throw new EntityValidationException("No se puede solicitar una comisión inactiva.");
        }
        if (espacio.getCapacidad() < comision.getCantidadEstudiantes()) {
            throw new EntityValidationException(
                    "La cantidad de estudiantes no puede ser mayor a la capacidad del espacio solicitado.");
        }
    }

    private void validarEspacioYEvento(Espacio espacio, Evento evento) {
        if (Boolean.FALSE.equals(espacio.getActivo())) {
            throw new EntityValidationException("No se puede solicitar un espacio inactivo.");
        }
        if (espacio.getCapacidad() < evento.getParticipantesMaximos()) {
            throw new EntityValidationException(
                    "La cantidad de participantes no puede ser mayor a la capacidad del espacio solicitado.");
        }
    }

    private void validarSolicitanteDeSolicitud(Solicitud solicitud) {
        if (solicitud.getEvento() != null) {
            if (solicitud.getEvento().getOrganizador() == null
                    || !Objects.equals(solicitud.getEvento().getOrganizador().getId(),
                    solicitud.getSolicitante().getId())) {
                throw new EntityValidationException(
                        "Solo la persona organizadora puede solicitar una reserva para el evento.");
            }
            return;
        }

        Comision comision = solicitud.getComision();
        if (comision == null || comision.getProfesor() == null
                || !Objects.equals(comision.getProfesor().getId(), solicitud.getSolicitante().getId())) {
            throw new EntityValidationException("Solo el profesor asignado a la comisión puede solicitar una reserva.");
        }
    }

    private DiaSemana convertirDiaSemana(DayOfWeek dia) {
        return switch (dia) {
            case MONDAY -> DiaSemana.LUNES;
            case TUESDAY -> DiaSemana.MARTES;
            case WEDNESDAY -> DiaSemana.MIERCOLES;
            case THURSDAY -> DiaSemana.JUEVES;
            case FRIDAY -> DiaSemana.VIERNES;
            case SATURDAY -> DiaSemana.SABADO;
            case SUNDAY -> DiaSemana.DOMINGO;
        };
    }

    private void notificarSolicitanteCambioEstado(Solicitud solicitud) {

        Usuario solicitante = solicitud.getSolicitante();

        boolean aceptada =
                solicitud.getEstado() == EstadoSolicitud.ACEPTADA;

        boolean esModificacion =
                solicitud.getReservaOriginal() != null;

        String titulo;
        String mensaje;

        if (aceptada) {

            titulo = esModificacion
                    ? "Solicitud de modificación aprobada"
                    : "Solicitud de reserva aprobada";

            mensaje = esModificacion
                    ? "Tu solicitud de modificación de reserva fue aprobada."
                    : "Tu solicitud de reserva fue aprobada.";

        } else {

            titulo = esModificacion
                    ? "Solicitud de modificación rechazada"
                    : "Solicitud de reserva rechazada";

            mensaje = esModificacion
                    ? "Tu solicitud de modificación de reserva fue rechazada."
                    : "Tu solicitud de reserva fue rechazada.";
        }

        if (solicitud.getComentarioAdmin() != null
                && !solicitud.getComentarioAdmin().isBlank()) {

            mensaje += " Comentario del administrador: "
                    + solicitud.getComentarioAdmin();
        }

        String claveUnica =
                "SOLICITUD_ESTADO_CAMBIADO:"
                        + solicitud.getId()
                        + ":"
                        + solicitud.getEstado();

        eventPublisher.publishEvent(
                new NotificacionEvent(
                        solicitante.getId(),
                        TipoNotificacion.SOLICITUD_ESTADO_CAMBIADO,
                        titulo,
                        mensaje,
                        TipoReferenciaNotificacion.SOLICITUD,
                        solicitud.getId(),
                        null,
                        claveUnica
                )
        );
    }

    private void notificarAdministradoresNuevaSolicitud(
            Solicitud solicitud,
            boolean esModificacion
    ) {

        List<Usuario> administradores =
                usuarioService.obtenerAdministradoresActivos();

        Usuario solicitante = solicitud.getSolicitante();

        String nombreSolicitante =
                solicitante.getNombre()
                        + " "
                        + solicitante.getApellido();

        String titulo = esModificacion
                ? "Nueva solicitud de modificación"
                : "Nueva solicitud de reserva";

        String mensaje = esModificacion
                ? nombreSolicitante
                + " realizó una solicitud para modificar una reserva."
                : solicitud.getEvento() != null
                ? nombreSolicitante + " solicitó una reserva para el evento "
                + solicitud.getEvento().getNombre() + "."
                : nombreSolicitante + " realizó una nueva solicitud de reserva.";

        for (Usuario administrador : administradores) {

            String claveUnica =
                    "SOLICITUD_CREADA:"
                            + solicitud.getId()
                            + ":"
                            + administrador.getId();

            eventPublisher.publishEvent(
                    new NotificacionEvent(
                            administrador.getId(),
                            TipoNotificacion.SOLICITUD_CREADA,
                            titulo,
                            mensaje,
                            TipoReferenciaNotificacion.SOLICITUD,
                            solicitud.getId(),
                            null,
                            claveUnica
                    )
            );
        }
    }

    private void notificarAdministradoresSolicitudGestionada(
            Solicitud solicitud,
            Long administradorId
    ) {
        Usuario administrador =
                usuarioService.obtenerPorId(administradorId);

        List<Usuario> administradores =
                usuarioService.obtenerAdministradoresActivos();

        String nombreAdministrador =
                administrador.getNombre()
                        + " "
                        + administrador.getApellido();

        String accion =
                solicitud.getEstado() == EstadoSolicitud.ACEPTADA
                        ? "aprobada"
                        : "rechazada";

        String titulo = "Solicitud gestionada";

        String mensaje =
                "La solicitud #"
                        + solicitud.getId()
                        + " fue "
                        + accion
                        + " por "
                        + nombreAdministrador
                        + ".";

        for (Usuario destinatario : administradores) {

            String claveUnica =
                    "SOLICITUD_GESTIONADA:"
                            + solicitud.getId()
                            + ":"
                            + solicitud.getEstado()
                            + ":"
                            + destinatario.getId();

            eventPublisher.publishEvent(
                    new NotificacionEvent(
                            destinatario.getId(),
                            TipoNotificacion.SOLICITUD_GESTIONADA,
                            titulo,
                            mensaje,
                            TipoReferenciaNotificacion.SOLICITUD,
                            solicitud.getId(),
                            null,
                            claveUnica
                    )
            );
        }
    }


}
