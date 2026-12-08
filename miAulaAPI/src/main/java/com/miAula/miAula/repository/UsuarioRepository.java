package com.miAula.miAula.repository;

import java.util.List;
import java.util.Optional;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.miAula.miAula.entities.Usuario;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long>{
    
    @EntityGraph(attributePaths = {"usuarioRoles", "usuarioRoles.rol"})
    Optional<Usuario> findByEmail(String email);

    @EntityGraph(attributePaths = {"usuarioRoles", "usuarioRoles.rol"})
    List<Usuario> findByActivoTrueOrderByApellidoAscNombreAsc();

    @Query("""
            select distinct u
            from Usuario u
            join u.usuarioRoles usuarioRol
            join usuarioRol.rol rol
            where u.activo = true
              and rol.activo = true
              and lower(rol.nombre) = lower(:nombreRol)
            order by u.apellido, u.nombre
            """)
    List<Usuario> findActiveUsersByRoleName(@Param("nombreRol") String nombreRol);

    boolean existsByEmail(String email);

    @Query("""
            select count(u)
            from Usuario u
            join u.usuarioRoles ur
            where ur.rol.id = :rolId
              and (
                  select count(otraAsignacion)
                  from UsuarioRol otraAsignacion
                  where otraAsignacion.usuario.id = u.id
              ) = 1
            """)
    long countUsersWithOnlyRole(@Param("rolId") Long rolId);

    @EntityGraph(attributePaths = {"usuarioRoles", "usuarioRoles.rol"})
    @Query("""
            SELECT DISTINCT u
            FROM Usuario u
            JOIN u.usuarioRoles ur
            JOIN ur.rol r
            WHERE LOWER(r.nombre) = 'administrador'
              AND u.activo = true
            """)
    List<Usuario> findAdministradoresActivos();
}
