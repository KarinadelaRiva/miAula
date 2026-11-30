package com.miAula.miAula.service;

import com.miAula.miAula.dtos.notificacion.NotificacionResponseDTO;
import com.miAula.miAula.entities.Notificacion;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.TipoNotificacion;
import com.miAula.miAula.entities.enums.TipoReferenciaNotificacion;
import com.miAula.miAula.exceptions.ResourceNotFoundException;
import com.miAula.miAula.repository.NotificacionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class NotificacionService {

    private final NotificacionRepository notificacionRepository;
    private final UsuarioService usuarioService;

    public NotificacionService(
            NotificacionRepository notificacionRepository,
            UsuarioService usuarioService
    ) {
        this.notificacionRepository = notificacionRepository;
        this.usuarioService = usuarioService;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Notificacion crear(
            Long destinatarioId,
            TipoNotificacion tipo,
            String titulo,
            String mensaje,
            TipoReferenciaNotificacion referenciaTipo,
            Long referenciaId,
            String urlDestino,
            String claveUnica
    ) {

        // Evita crear dos veces una notificación identificada con la misma clave.
        if (claveUnica != null
                && !claveUnica.isBlank()
                && notificacionRepository.existsByClaveUnica(claveUnica)) {
            return null;
        }

        Usuario destinatario = usuarioService.obtenerPorId(destinatarioId);

        Notificacion notificacion = Notificacion.builder()
                .destinatario(destinatario)
                .tipo(tipo)
                .titulo(titulo)
                .mensaje(mensaje)
                .fechaCreacion(LocalDateTime.now())
                .leida(false)
                .referenciaTipo(referenciaTipo)
                .referenciaId(referenciaId)
                .urlDestino(urlDestino)
                .claveUnica(claveUnica)
                .build();

        return notificacionRepository.save(notificacion);
    }

    public List<NotificacionResponseDTO> obtenerPorUsuario(Long usuarioId) {
        return notificacionRepository
                .findByDestinatario_IdOrderByFechaCreacionDesc(usuarioId)
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    public List<NotificacionResponseDTO> obtenerNoLeidas(Long usuarioId) {
        return notificacionRepository
                .findByDestinatario_IdAndLeidaFalseOrderByFechaCreacionDesc(usuarioId)
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    public long contarNoLeidas(Long usuarioId) {
        return notificacionRepository
                .countByDestinatario_IdAndLeidaFalse(usuarioId);
    }

    @Transactional
    public NotificacionResponseDTO marcarComoLeida(
            Long notificacionId,
            Long usuarioId
    ) {
        Notificacion notificacion = obtenerNotificacion(notificacionId);

        if (!notificacion.getDestinatario().getId().equals(usuarioId)) {
            throw new ResourceNotFoundException(
                    "Notificación no encontrada con ID: " + notificacionId
            );
        }

        if (!Boolean.TRUE.equals(notificacion.getLeida())) {
            notificacion.setLeida(true);
            notificacion.setFechaLectura(LocalDateTime.now());
            notificacionRepository.save(notificacion);
        }

        return toResponseDTO(notificacion);
    }

    @Transactional
    public void marcarTodasComoLeidas(Long usuarioId) {
        List<Notificacion> noLeidas =
                notificacionRepository
                        .findByDestinatario_IdAndLeidaFalseOrderByFechaCreacionDesc(usuarioId);

        LocalDateTime fechaLectura = LocalDateTime.now();

        noLeidas.forEach(notificacion -> {
            notificacion.setLeida(true);
            notificacion.setFechaLectura(fechaLectura);
        });

        notificacionRepository.saveAll(noLeidas);
    }

    public boolean existeClaveUnica(String claveUnica) {
        return claveUnica != null
                && !claveUnica.isBlank()
                && notificacionRepository.existsByClaveUnica(claveUnica);
    }

    private Notificacion obtenerNotificacion(Long id) {
        return notificacionRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Notificación no encontrada con ID: " + id
                        )
                );
    }

    private NotificacionResponseDTO toResponseDTO(Notificacion notificacion) {
        return NotificacionResponseDTO.builder()
                .id(notificacion.getId())
                .tipo(notificacion.getTipo())
                .titulo(notificacion.getTitulo())
                .mensaje(notificacion.getMensaje())
                .fechaCreacion(notificacion.getFechaCreacion())
                .leida(notificacion.getLeida())
                .fechaLectura(notificacion.getFechaLectura())
                .referenciaTipo(notificacion.getReferenciaTipo())
                .referenciaId(notificacion.getReferenciaId())
                .urlDestino(notificacion.getUrlDestino())
                .build();
    }
}