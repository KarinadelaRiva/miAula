package com.miAula.miAula.repository;

import com.miAula.miAula.entities.Rol;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RolRepository extends JpaRepository<Rol, Long> {

    @EntityGraph(attributePaths = "permisos")
    @Override
    List<Rol> findAll();

    @EntityGraph(attributePaths = "permisos")
    @Override
    Optional<Rol> findById(Long id);

    Optional<Rol> findByCodigoIgnoreCase(String codigo);

    Optional<Rol> findByNombreIgnoreCase(String nombre);
}
