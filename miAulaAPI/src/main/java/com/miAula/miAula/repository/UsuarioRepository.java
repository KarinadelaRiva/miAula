package com.miAula.miAula.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.miAula.miAula.entities.Usuario;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long>{
    
    @EntityGraph(attributePaths = {"usuarioRoles", "usuarioRoles.rol"})
    Optional<Usuario> findByEmail(String email);
    boolean existsByEmail(String email);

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
