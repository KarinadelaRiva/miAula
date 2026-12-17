package com.miAula.miAula.repository;

import com.miAula.miAula.entities.Comision;
import com.miAula.miAula.entities.enums.Permiso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ComisionRepository extends JpaRepository<Comision, Long> {
    Optional<Comision> findByCantidadEstudiantes(Integer cantidad);
    List<Comision> findByCantidadEstudiantesBetween(Integer minimo, Integer maximo);
    Optional<Comision> findByCodigoContainingIgnoreCase(String codigo);
    List<Comision> findByMateriaId(Long materiaId);
    List<Comision> findByProfesorId(Long profesorId);
    List<Comision> findByProfesorIdAndActivoTrue(Long profesorId);
    List<Comision> findByActivoTrue();
    boolean existsByCodigoIgnoreCase(String codigo);
    boolean existsByCodigoIgnoreCaseAndIdNot(String codigo, Long id);
    boolean existsByNombreIgnoreCaseAndMateriaId(String nombre, Long materiaId);
    boolean existsByNombreIgnoreCaseAndMateriaIdAndIdNot(String nombre, Long materiaId, Long id);
    boolean existsByCarrera_IdAndActivoTrue(Long carreraId);
    boolean existsByCarrera_IdAndMateria_IdAndActivoTrue(Long carreraId, Long materiaId);
    boolean existsByMateria_IdAndActivoTrue(Long materiaId);
    boolean existsByProfesor_IdAndActivoTrue(Long profesorId);

    @Query("""
            select distinct concat(c.nombre, concat(' - ', p.apellido))
            from Comision c
            join c.profesor p
            join p.usuarioRoles ur
            where ur.rol.id = :rolId
              and c.activo = true
              and not exists (
                  select otroRol.id
                  from UsuarioRol otraAsignacion
                  join otraAsignacion.rol otroRol
                  join otroRol.permisos otroRolPermiso
                  where otraAsignacion.usuario.id = p.id
                    and otroRol.id <> :rolId
                    and otroRol.activo = true
                    and otroRolPermiso.id.permiso = :permiso
              )
            """)
    List<String> findActiveCommissionNamesWithProfessorSurnamesByRoleIdWithoutOtherPermission(
            @Param("rolId") Long rolId,
            @Param("permiso") Permiso permiso);
}