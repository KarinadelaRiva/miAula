package com.miAula.miAula.controller;

import com.miAula.miAula.dtos.comision.ComisionCreateDTO;
import com.miAula.miAula.dtos.comision.ComisionResponseDTO;
import com.miAula.miAula.dtos.comision.ComisionUpdateDTO;
import com.miAula.miAula.dtos.cronograma.CronogramaComisionDTO;
import com.miAula.miAula.dtos.usuario.UsuarioResponseDTO;
import com.miAula.miAula.entities.Comision;
import com.miAula.miAula.service.ComisionService;
import com.miAula.miAula.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/comisiones")
@Tag(name = "Comisiones", description = "Operaciones relacionadas con las comisiones.")
public class ComisionController {

    private final ComisionService comisionService;
    private final UsuarioService usuarioService;

    @Autowired
    public ComisionController(ComisionService comisionService, UsuarioService usuarioService) {
        this.comisionService = comisionService;
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('COMISION_BDD')")
    @Operation(
            summary = "Obtener todas las comisiones.",
            description = "Permite a administradores obtener todas las comisiones, activas e inactivas.")
    public ResponseEntity<List<ComisionResponseDTO>> obtenerComisiones() {
        return ResponseEntity.ok(comisionService.obtenerTodasComisionesDTO());
    }

    @GetMapping("/activas")
    @PreAuthorize("hasAuthority('RESERVA_CREAR')")
    @Operation(
            summary = "Obtener todas las comisiones activas.",
            description = "Permite a administradores obtener las comisiones activas de todos los profesores.")
    public ResponseEntity<List<ComisionResponseDTO>> obtenerComisionesActivas() {
        return ResponseEntity.ok(comisionService.obtenerComisionesActivasDTO());
    }

    @GetMapping("/mis-comisiones")
    @PreAuthorize("hasAnyAuthority('SOLICITUD_CREAR', 'COMISION_ME')")
    @Operation(
            summary = "Obtener las comisiones activas del profesor autenticado.",
            description = "Permite al profesor logueado obtener las comisiones activas asignadas a él.")
    public ResponseEntity<List<ComisionResponseDTO>> obtenerMisComisiones(Authentication authentication) {
        UsuarioResponseDTO profesor = usuarioService.obtenerPorEmailDto(authentication.getName());
        return ResponseEntity.ok(comisionService.obtenerComisionesPorProfesor(profesor.getId()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(
            summary = "Obtener comision por id.",
            description = "Permite a administradores obtener una comisión a través de su id.")
    public ResponseEntity<CronogramaComisionDTO> obtenerComisonPorId(
            @Parameter(description = "ID de la comisión a buscar", example = "1")
            @PathVariable Long id) {
        return new ResponseEntity<>(comisionService.obtenerComisionDTOPorId(id), HttpStatus.OK);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('COMISION_CREAR')")
    @Operation(
            summary = "Crear nueva comisión.",
            description = "Permite a administradores crear una nueva comisión.")
    public ResponseEntity<ComisionResponseDTO> crearComision(
            @Parameter(description = "DTO de creación de comisión", required = true)
            @Valid @RequestBody ComisionCreateDTO comisionCreateDTO) {
        Comision comision = comisionService.crearComisionDesdeDTO(comisionCreateDTO);
        ComisionResponseDTO respuesta = comisionService.comisionToComisionResponseDTO(comision);
        return new ResponseEntity<>(respuesta, HttpStatus.CREATED);
    }

    @PutMapping
    @PreAuthorize("hasAuthority('COMISION_EDITAR')")
    @Operation(
            summary = "Actualizar comision.",
            description = "Permite a administradores actualizar una comisión.")
    public ResponseEntity<ComisionResponseDTO> actualizarComision(
            @Parameter(description = "DTO de actualización de comisión", required = true)
            @Valid @RequestBody ComisionUpdateDTO comisionUpdateDTO,
            @RequestParam(defaultValue = "false") boolean confirmarAumento) {
        Comision comision = comisionService.actualizarComision(comisionUpdateDTO, confirmarAumento);
        ComisionResponseDTO respuesta = comisionService.comisionToComisionResponseDTO(comision);
        return new ResponseEntity<>(respuesta, HttpStatus.OK);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('COMISION_ELIMINAR')")
    @Operation(
            summary = "Eliminar comision.",
            description = "Permite a administradores eliminar una comisión a través de su id.")
    public ResponseEntity<Void> eliminarComision(
            @Parameter(description = "ID de la comisión a eliminar", example = "1")
            @PathVariable Long id) {
        comisionService.eliminarComision(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @PutMapping("/activar/{id}")
    @PreAuthorize("hasAuthority('COMISION_ELIMINAR')")
    @Operation(
            summary = "Reactivar comisión.",
            description = "Permite reactivar una comisión deshabilitada.")
    public ResponseEntity<Void> activarComision(
            @Parameter(description = "ID de la comisión a reactivar", example = "1")
            @PathVariable Long id) {
        comisionService.activarComision(id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @GetMapping("/por-materia/{materiaId}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @Operation(
            summary = "Obtener comisiones asociadas a materia.",
            description = "Permite a administradores obtener un listado de las comisiones de una materia.")
    public ResponseEntity<List<ComisionResponseDTO>> obtenerComisionesPorMateria(
            @Parameter(description = "ID de la materia", example = "1")
            @PathVariable Long materiaId) {
        List<ComisionResponseDTO> comisiones = comisionService.obtenerComisionesPorMateria(materiaId);

        if (comisiones.isEmpty()) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(comisiones);
    }

}
