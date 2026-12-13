package com.miAula.miAula.repository;

import com.miAula.miAula.entities.Solicitud;
import com.miAula.miAula.entities.enums.DiaSemana;
import com.miAula.miAula.entities.enums.EstadoSolicitud;
import com.miAula.miAula.entities.enums.Permiso;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface SolicitudRepository extends JpaRepository<Solicitud, Long> {

    @Override
    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            "recursos", "recursos.recurso"})
    Optional<Solicitud> findById(Long id);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            "recursos", "recursos.recurso"})
    List<Solicitud> findBySolicitante_Id(Long solicitanteId);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            })
    Page<Solicitud> findBySolicitante_Id(Long solicitanteId, Pageable pageable);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            "recursos", "recursos.recurso"})
    List<Solicitud> findByEstado(EstadoSolicitud estado);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            })
    Page<Solicitud> findByEstado(EstadoSolicitud estado, Pageable pageable);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            "recursos", "recursos.recurso"})
    List<Solicitud> findByEstadoAndSolicitante_Id(EstadoSolicitud estado, Long solicitanteId);

    boolean existsByEstadoAndSolicitante_IdAndActivoTrue(
            EstadoSolicitud estado, Long solicitanteId);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "reservaOriginal",
            "recursos", "recursos.recurso"})
    List<Solicitud> findAllByOrderByFechaHoraSolicitudDesc();

    List<Solicitud> findByEstadoAndDiaDeLaSemanaAndDiaDeInicioLessThanEqualAndDiaDeFinGreaterThanEqual(
            EstadoSolicitud estado, DiaSemana dia, LocalDate fechaFin, LocalDate fechaInicio);

    boolean existsByReservaOriginal_IdAndEstadoAndActivoTrue(Long reservaOriginalId, EstadoSolicitud estado);

    @Query("""
            select count(s)
            from Solicitud s
            join s.solicitante u
            join u.usuarioRoles ur
            where ur.rol.id = :rolId
              and s.estado = :estado
              and s.activo = true
              and not exists (
                  select otroRol.id
                  from UsuarioRol otraAsignacion
                  join otraAsignacion.rol otroRol
                  join otroRol.permisos otroRolPermiso
                  where otraAsignacion.usuario.id = u.id
                    and otroRol.id <> :rolId
                    and otroRol.activo = true
                    and otroRolPermiso.id.permiso = :permiso
              )
            """)
    long contarActivasPorEstadoYRolSolicitanteSinOtroRolConPermiso(
            @Param("estado") EstadoSolicitud estado,
            @Param("rolId") Long rolId,
            @Param("permiso") Permiso permiso);
}
