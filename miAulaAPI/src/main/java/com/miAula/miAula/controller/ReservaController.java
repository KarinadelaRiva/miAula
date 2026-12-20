package com.miAula.miAula.controller;

import com.miAula.miAula.dtos.reserva.ReservaModificableDTO;
import com.miAula.miAula.dtos.reserva.ReservaCalendarioDTO;
import com.miAula.miAula.dtos.reserva.ReservaCreateDTO;
import com.miAula.miAula.dtos.reserva.ReservaDetalleDTO;
import com.miAula.miAula.service.ReservaService;
import com.miAula.miAula.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;

@RestController
@RequestMapping("/reservas")
@Tag(name = "Reservas", description = "Operaciones relacionadas con las reservas.")
public class ReservaController {

    private final ReservaService reservaService;
    private final UsuarioService usuarioService;

    public ReservaController(ReservaService reservaService, UsuarioService usuarioService) {
        this.reservaService = reservaService;
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @Operation(summary = "Obtener reservas para el calendario.")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerReservas() {
        return ResponseEntity.ok(reservaService.obtenerReservasParaCalendario());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('RESERVA_CREAR')")
    public ResponseEntity<ReservaCalendarioDTO> crearReserva(
            @Valid @RequestBody ReservaCreateDTO reserva) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservaService.crearDirectamente(reserva));
    }

    @GetMapping("/mis-reservas")
    @PreAuthorize("hasAuthority('RESERVA_ME')")
    @Operation(summary = "Obtener las reservas del profesor autenticado.")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerMisReservas(Authentication authentication) {
        return ResponseEntity.ok(reservaService.obtenerReservasDeUsuario(authentication.getName()));
    }

    @GetMapping("/mis-reservas/activas")
    @PreAuthorize("hasAuthority('RESERVA_ME')")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerMisReservasActivas(
            Authentication authentication) {
        return ResponseEntity.ok(reservaService.obtenerReservasActivasDeUsuario(authentication.getName()));
    }

    @GetMapping("/mis-reservas/inactivas")
    @PreAuthorize("hasAuthority('RESERVA_ME')")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerMisReservasInactivas(
            Authentication authentication) {
        return ResponseEntity.ok(reservaService.obtenerReservasInactivasDeUsuario(authentication.getName()));
    }

    @GetMapping("/mis-reservas/terminadas")
    @PreAuthorize("hasAuthority('RESERVA_ME')")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerMisReservasTerminadas(
            Authentication authentication) {
        return ResponseEntity.ok(reservaService.obtenerReservasTerminadasDeUsuario(authentication.getName()));
    }

    @GetMapping("/activas")
    @PreAuthorize("hasAuthority('RESERVA_BDD')")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerReservasActivas() {
        return new ResponseEntity<>(reservaService.obtenerReservasActivas(), HttpStatus.OK);
    }

    @GetMapping("/inactivas")
    @PreAuthorize("hasAuthority('RESERVA_BDD')")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerReservasInactivas() {
        return ResponseEntity.ok(reservaService.obtenerReservasInactivas());
    }

    @GetMapping("/terminadas")
    @PreAuthorize("hasAuthority('RESERVA_BDD')")
    public ResponseEntity<List<ReservaCalendarioDTO>> obtenerReservasTerminadas() {
        return new ResponseEntity<>(reservaService.obtenerReservasTerminadas(), HttpStatus.OK);
    }

    @GetMapping("/{id}/detalle")
    @PreAuthorize("hasAnyAuthority('RESERVA_BDD', 'RESERVA_ME')")
    public ResponseEntity<ReservaDetalleDTO> obtenerDetalleReserva(
            @PathVariable Long id,
            Authentication authentication) {
        boolean puedeVerTodas = authentication.getAuthorities().stream()
                .anyMatch(authority -> "RESERVA_BDD".equals(authority.getAuthority()));
        ReservaDetalleDTO detalle = puedeVerTodas
                ? reservaService.obtenerDetalle(id)
                : reservaService.obtenerDetalleDeUsuario(id, authentication.getName());
        return ResponseEntity.ok(detalle);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('RESERVA_ELIMINAR')")
    public ResponseEntity<Void> desactivarReserva(@PathVariable Long id) {
        reservaService.desactivarReserva(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("mi-reserva/{id}")
    @PreAuthorize("hasAuthority('SOLICITUD_CREAR')")
    public ResponseEntity<Void> desactivarMiReserva(
            @PathVariable Long id,
            Authentication authentication) {
        reservaService.desactivarReserva(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/mias/modificables")
    @PreAuthorize("hasAnyAuthority('RESERVA_CREAR', 'SOLICITUD_CREAR')")
    @Operation(summary = "Obtener reservas actuales y futuras del profesor para solicitar una modificación.")
    public ResponseEntity<List<ReservaModificableDTO>> obtenerMisReservasModificables(
            Authentication authentication) {
        Long solicitanteId = usuarioService.obtenerPorEmailDto(authentication.getName()).getId();
        return ResponseEntity.ok(reservaService.obtenerModificables(solicitanteId));
    }
}
