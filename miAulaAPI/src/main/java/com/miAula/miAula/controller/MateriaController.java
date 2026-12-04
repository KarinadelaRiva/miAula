package com.miAula.miAula.controller;

import com.miAula.miAula.dtos.materia.MateriaCreateDTO;
import com.miAula.miAula.dtos.materia.MateriaEstadoDTO;
import com.miAula.miAula.dtos.materia.MateriaResponseDTO;
import com.miAula.miAula.dtos.materia.MateriaUpdateDTO;
import com.miAula.miAula.service.CarreraMateriaService;
import com.miAula.miAula.service.MateriaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

@RestController
@RequestMapping("/materias")
@CrossOrigin(origins = "http://localhost:4200")
@Tag(name = "Materias", description = "Operaciones relacionadas con las materias.")
public class MateriaController {

    private final MateriaService materiaService;
    private final CarreraMateriaService carreraMateriaService;

    public MateriaController(
            MateriaService materiaService,
            CarreraMateriaService carreraMateriaService) {
        this.materiaService = materiaService;
        this.carreraMateriaService = carreraMateriaService;
    }

    @GetMapping
    public ResponseEntity<List<MateriaResponseDTO>> obtenerMaterias() {
        return ResponseEntity.ok(materiaService.obtenerTodas());
    }

    @GetMapping("/administracion")
    @PreAuthorize("hasAuthority('MATERIA_BDD')")
    public ResponseEntity<List<MateriaResponseDTO>> obtenerMateriasParaAdministracion() {
        return ResponseEntity.ok(materiaService.obtenerTodasParaAdministracion());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MateriaResponseDTO> obtenerMateriaPorId(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                materiaService.obtenerDTOPorId(id)
        );
    }

    @PostMapping
    @PreAuthorize("hasAuthority('MATERIA_CREAR')")
    public ResponseEntity<MateriaResponseDTO> crearMateria(
            @Valid @RequestBody MateriaCreateDTO dto) {

        MateriaResponseDTO materiaCreada =
                carreraMateriaService.crearMateriaConAsignacion(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(materiaCreada);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('MATERIA_EDITAR')")
    public ResponseEntity<MateriaResponseDTO> actualizarMateria(
            @PathVariable Long id,
            @Valid @RequestBody MateriaUpdateDTO dto) {

        MateriaResponseDTO materiaActualizada =
                materiaService.actualizarMateria(id, dto);

        return ResponseEntity.ok(materiaActualizada);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAuthority('MATERIA_ELIMINAR')")
    public ResponseEntity<MateriaResponseDTO> actualizarEstado(
            @PathVariable Long id,
            @Valid @RequestBody MateriaEstadoDTO estado) {

        return ResponseEntity.ok(
                materiaService.actualizarEstado(id, estado.getActivo())
        );
    }

}