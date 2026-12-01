package com.miAula.miAula.controller;

import com.miAula.miAula.dtos.rol.RolEstadoDTO;
import com.miAula.miAula.dtos.rol.RolRequestDTO;
import com.miAula.miAula.dtos.rol.RolResponseDTO;
import com.miAula.miAula.entities.enums.Permiso;
import com.miAula.miAula.service.RolService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/roles")
//@PreAuthorize("hasAuthority('ROL_BDD')")
public class RolController {

    private final RolService rolService;

    public RolController(RolService rolService) {
        this.rolService = rolService;
    }

    @GetMapping
    public List<RolResponseDTO> obtenerTodos() {
        return rolService.obtenerTodos();
    }

    @GetMapping("/permisos")
    public List<Permiso> obtenerPermisosDisponibles() {
        return rolService.obtenerPermisosDisponibles();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    //@PreAuthorize("hasAuthority('ROL_BDD') and hasAuthority('ROL_CREAR')")
    public RolResponseDTO crear(@Valid @RequestBody RolRequestDTO dto) {
        return rolService.crear(dto);
    }

    @PutMapping("/{id}")
    //@PreAuthorize("hasAuthority('ROL_BDD') and hasAuthority('ROL_EDITAR')")
    public RolResponseDTO actualizar(
            @PathVariable Long id,
            @Valid @RequestBody RolRequestDTO dto) {
        return rolService.actualizar(id, dto);
    }

    @DeleteMapping("/{id}")
    //@PreAuthorize("hasAuthority('ROL_BDD') and hasAuthority('ROL_ELIMINAR')")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        rolService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
