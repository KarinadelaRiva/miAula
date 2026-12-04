package com.miAula.miAula.service;

import com.miAula.miAula.dtos.rol.RolRequestDTO;
import com.miAula.miAula.dtos.rol.RolResponseDTO;
import com.miAula.miAula.entities.Rol;
import com.miAula.miAula.entities.enums.Permiso;
import com.miAula.miAula.entities.tablas_intermedias.RolPermiso;
import com.miAula.miAula.entities.tablas_intermedias.RolPermisoId;
import com.miAula.miAula.exceptions.ResourceConflictException;
import com.miAula.miAula.exceptions.ResourceNotFoundException;
import com.miAula.miAula.repository.RolRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Service
public class RolService {

    private final RolRepository rolRepository;

    public RolService(RolRepository rolRepository) {
        this.rolRepository = rolRepository;
    }

    public List<RolResponseDTO> obtenerTodos() {
        return rolRepository.findAll()
                .stream()
                .map(this::aResponseDTO)
                .toList();
    }

    public List<Permiso> obtenerPermisosDisponibles() {
        return List.of(Permiso.values());
    }

    @Transactional
    public RolResponseDTO crear(RolRequestDTO dto) {
        String codigo = normalizarCodigo(dto.getCodigo());
        String nombre = dto.getNombre().trim();
        validarUnicidad(codigo, nombre, null);

        Rol rol = Rol.builder()
                .codigo(codigo)
                .nombre(nombre)
                .descripcion(normalizarDescripcion(dto.getDescripcion()))
                .activo(true)
                .build();
        rol = rolRepository.save(rol);

        reemplazarPermisos(rol, dto.getPermisos());
        return aResponseDTO(rolRepository.save(rol));
    }

    @Transactional
    public RolResponseDTO actualizar(Long id, RolRequestDTO dto) {
        Rol rol = obtenerPorId(id);
        String codigo = normalizarCodigo(dto.getCodigo());
        String nombre = dto.getNombre().trim();
        validarUnicidad(codigo, nombre, id);

        rol.setCodigo(codigo);
        rol.setNombre(nombre);
        rol.setDescripcion(normalizarDescripcion(dto.getDescripcion()));
        reemplazarPermisos(rol, dto.getPermisos());

        return aResponseDTO(rolRepository.save(rol));
    }

    @Transactional
    public void eliminar(Long id) {
        Rol rol = obtenerPorId(id);
        rolRepository.delete(rol);
    }

    private Rol obtenerPorId(Long id) {
        return rolRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Rol no encontrado con ID: " + id));
    }

    private void validarUnicidad(String codigo, String nombre, Long idActual) {
        rolRepository.findByCodigoIgnoreCase(codigo)
                .filter(rol -> !Objects.equals(rol.getId(), idActual))
                .ifPresent(rol -> {
                    throw new ResourceConflictException(
                            "Ya existe un rol con el código " + codigo);
                });

        rolRepository.findByNombreIgnoreCase(nombre)
                .filter(rol -> !Objects.equals(rol.getId(), idActual))
                .ifPresent(rol -> {
                    throw new ResourceConflictException(
                            "Ya existe un rol con el nombre " + nombre);
                });
    }

    private void reemplazarPermisos(Rol rol, List<Permiso> permisosNuevos) {
        Set<Permiso> deseados = new HashSet<>(permisosNuevos);
        rol.getPermisos().removeIf(
                rolPermiso -> !deseados.contains(rolPermiso.getId().getPermiso()));

        Set<Permiso> actuales = rol.getPermisos()
                .stream()
                .map(rolPermiso -> rolPermiso.getId().getPermiso())
                .collect(java.util.stream.Collectors.toSet());

        for (Permiso permiso : deseados) {
            if (!actuales.contains(permiso)) {
                rol.getPermisos().add(RolPermiso.builder()
                        .id(new RolPermisoId(rol.getId(), permiso))
                        .rol(rol)
                        .build());
            }
        }
    }

    private RolResponseDTO aResponseDTO(Rol rol) {
        return RolResponseDTO.builder()
                .id(rol.getId())
                .codigo(rol.getCodigo())
                .nombre(rol.getNombre())
                .descripcion(rol.getDescripcion())
                .activo(rol.getActivo())
                .permisos(rol.getPermisos()
                        .stream()
                        .map(rolPermiso -> rolPermiso.getId().getPermiso())
                        .sorted()
                        .toList())
                .build();
    }

    private String normalizarCodigo(String codigo) {
        return codigo.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizarDescripcion(String descripcion) {
        return descripcion == null || descripcion.isBlank()
                ? null
                : descripcion.trim();
    }
}
