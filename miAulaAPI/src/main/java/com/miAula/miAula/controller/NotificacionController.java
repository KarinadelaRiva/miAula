package com.miAula.miAula.controller;

import com.miAula.miAula.dtos.notificacion.NotificacionResponseDTO;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.service.NotificacionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/notificaciones")
public class NotificacionController {

    private final NotificacionService notificacionService;

    public NotificacionController(NotificacionService notificacionService) {
        this.notificacionService = notificacionService;
    }

    /**
     * Devuelve todas las notificaciones del usuario autenticado,
     * ordenadas desde la más reciente.
     */
    @GetMapping
    public ResponseEntity<List<NotificacionResponseDTO>> obtenerMisNotificaciones(
            Authentication authentication) {

        Usuario usuario = (Usuario) authentication.getPrincipal();

        return ResponseEntity.ok(
                notificacionService.obtenerPorUsuario(usuario.getId())
        );
    }

    /**
     * Devuelve solamente las notificaciones que todavía
     * no fueron leídas por el usuario autenticado.
     */
    @GetMapping("/no-leidas")
    public ResponseEntity<List<NotificacionResponseDTO>> obtenerMisNotificacionesNoLeidas(
            Authentication authentication) {

        Usuario usuario = (Usuario) authentication.getPrincipal();

        return ResponseEntity.ok(
                notificacionService.obtenerNoLeidas(usuario.getId())
        );
    }

    /**
     * Devuelve la cantidad de notificaciones no leídas.
     * Se utilizará para el contador de la campana del frontend.
     */
    @GetMapping("/no-leidas/count")
    public ResponseEntity<Map<String, Long>> contarMisNotificacionesNoLeidas(
            Authentication authentication) {

        Usuario usuario = (Usuario) authentication.getPrincipal();

        long cantidad = notificacionService.contarNoLeidas(usuario.getId());

        return ResponseEntity.ok(
                Map.of("cantidad", cantidad)
        );
    }

    /**
     * Marca como leída una notificación perteneciente
     * al usuario autenticado.
     */
    @PatchMapping("/{id}/leer")
    public ResponseEntity<NotificacionResponseDTO> marcarComoLeida(
            Authentication authentication,
            @PathVariable Long id) {

        Usuario usuario = (Usuario) authentication.getPrincipal();

        return ResponseEntity.ok(
                notificacionService.marcarComoLeida(
                        id,
                        usuario.getId()
                )
        );
    }

    /**
     * Marca todas las notificaciones pendientes del usuario
     * autenticado como leídas.
     */
    @PatchMapping("/leer-todas")
    public ResponseEntity<Void> marcarTodasComoLeidas(
            Authentication authentication) {

        Usuario usuario = (Usuario) authentication.getPrincipal();

        notificacionService.marcarTodasComoLeidas(usuario.getId());

        return ResponseEntity.noContent().build();
    }
}