package com.miAula.miAula.service;

import com.miAula.miAula.dtos.rol.RolRequestDTO;
import com.miAula.miAula.dtos.rol.RolResponseDTO;
import com.miAula.miAula.entities.Rol;
import com.miAula.miAula.entities.enums.EstadoSolicitud;
import com.miAula.miAula.entities.enums.Permiso;
import com.miAula.miAula.entities.tablas_intermedias.RolPermiso;
import com.miAula.miAula.entities.tablas_intermedias.RolPermisoId;
import com.miAula.miAula.exceptions.ResourceConflictException;
import com.miAula.miAula.exceptions.ResourceNotFoundException;
import com.miAula.miAula.repository.ComisionRepository;
import com.miAula.miAula.repository.EventoRepository;
import com.miAula.miAula.repository.RolRepository;
import com.miAula.miAula.repository.SolicitudRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

@Service
public class RolService {

    private final RolRepository rolRepository;
    private final SolicitudRepository solicitudRepository;
    private final ComisionRepository comisionRepository;
    private final EventoRepository eventoRepository;

    public RolService(
            RolRepository rolRepository,
            SolicitudRepository solicitudRepository,
            ComisionRepository comisionRepository,
            EventoRepository eventoRepository) {
        this.rolRepository = rolRepository;
        this.solicitudRepository = solicitudRepository;
        this.comisionRepository = comisionRepository;
        this.eventoRepository = eventoRepository;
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
        validarPermisosAlActualizar(rol, dto.getPermisos());

        rol.setCodigo(codigo);
        rol.setNombre(nombre);
        rol.setDescripcion(normalizarDescripcion(dto.getDescripcion()));
        reemplazarPermisos(rol, dto.getPermisos());

        return aResponseDTO(rolRepository.save(rol));
    }

    private void validarPermisosAlActualizar(
            Rol rol, List<Permiso> permisosNuevos) {
        List<String> conflictos = new ArrayList<>();

        boolean tienePermisoCrear = rol.getPermisos().stream()
                .anyMatch(rolPermiso -> rolPermiso.getId().getPermiso() == Permiso.SOLICITUD_CREAR);
        boolean conservaPermisoCrear = permisosNuevos.contains(Permiso.SOLICITUD_CREAR);

        if (Boolean.TRUE.equals(rol.getActivo())
                && tienePermisoCrear
                && !conservaPermisoCrear
                && solicitudRepository.contarActivasPorEstadoYRolSolicitanteSinOtroRolConPermiso(
                        EstadoSolicitud.PENDIENTE, rol.getId(), Permiso.SOLICITUD_CREAR) > 0) {
            conflictos.add("Permiso 'Crear' en Solicitudes: hay solicitudes pendientes de "
                    + "aprobación de usuarios con este rol");
        }

        boolean tienePermisoVerComisiones = rol.getPermisos().stream()
                .anyMatch(rolPermiso ->
                        rolPermiso.getId().getPermiso() == Permiso.COMISION_ME);
        boolean conservaPermisoVerComisiones = permisosNuevos.contains(Permiso.COMISION_ME);

        if (Boolean.TRUE.equals(rol.getActivo())
                && tienePermisoVerComisiones
                && !conservaPermisoVerComisiones) {
            List<String> comisiones = comisionRepository
                    .findActiveCommissionNamesWithProfessorSurnamesByRoleIdWithoutOtherPermission(
                            rol.getId(), Permiso.COMISION_ME);
            if (!comisiones.isEmpty()) {
                conflictos.add("Permiso 'Ver mis comisiones': usuarios con este rol están "
                        + "asignados a estas comisiones activas: " + String.join(", ", comisiones));
            }
        }

        boolean tienePermisoVerEventos = rol.getPermisos().stream()
                .anyMatch(rolPermiso ->
                        rolPermiso.getId().getPermiso() == Permiso.EVENTO_ME);
        boolean conservaPermisoVerEventos = permisosNuevos.contains(Permiso.EVENTO_ME);

        if (Boolean.TRUE.equals(rol.getActivo())
                && tienePermisoVerEventos
                && !conservaPermisoVerEventos) {
            List<String> eventos = eventoRepository
                    .findActiveEventNamesWithOrganizerSurnamesByRoleWithoutOtherPermission(
                            rol.getId(), Permiso.EVENTO_ME);
            if (!eventos.isEmpty()) {
                conflictos.add("Permiso 'Ver mis eventos': usuarios con este rol están "
                        + "asignados a estos eventos activos: " + String.join(", ", eventos));
            }
        }

        if (!conflictos.isEmpty()) {
            throw new ResourceConflictException(
                    "No se puede actualizar el rol:", conflictos);
        }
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
