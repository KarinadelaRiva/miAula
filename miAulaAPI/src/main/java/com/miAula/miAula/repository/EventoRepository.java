package com.miAula.miAula.repository;

import com.miAula.miAula.entities.Evento;
import com.miAula.miAula.entities.enums.Permiso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EventoRepository extends JpaRepository<Evento, Long> {

    // Buscar un evento por código
    Optional<Evento> findByCodigo(String codigo);

    // Validar que no se repita el código
    boolean existsByCodigo(String codigo);

    // Listado completo para ADMIN,
    // incluyendo activos e inactivos
    List<Evento> findAllByOrderByNombreAsc();

    // Eventos activos
    List<Evento> findByActivoTrueOrderByNombreAsc();

    // Eventos activos asociados a un organizador
    List<Evento> findByOrganizador_IdAndActivoTrueOrderByNombreAsc(Long organizadorId);

    boolean existsByOrganizador_IdAndActivoTrue(Long organizadorId);

    @Query("""
            select distinct e.nombre
            from Evento e
            where e.activo = true
              and e.organizador.id = :organizadorId
            """)
    List<String> findActiveEventNamesByOrganizerId(
            @Param("organizadorId") Long organizadorId);

    @Query("""
            select distinct concat(e.nombre, concat(' - ', organizador.apellido))
            from Evento e
            join e.organizador organizador
            join organizador.usuarioRoles ur
            where e.activo = true
              and ur.rol.id = :rolId
              and not exists (
                  select otroRol.id
                  from UsuarioRol otraAsignacion
                  join otraAsignacion.rol otroRol
                  join otroRol.permisos otroRolPermiso
                  where otraAsignacion.usuario.id = organizador.id
                    and otroRol.id <> :rolId
                    and otroRol.activo = true
                    and otroRolPermiso.id.permiso = :permiso
              )
            """)
    List<String> findActiveEventNamesWithOrganizerSurnamesByRoleWithoutOtherPermission(
            @Param("rolId") Long rolId,
            @Param("permiso") Permiso permiso);
}