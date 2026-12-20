package com.miAula.miAula.repository;

import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.enums.DiaSemana;
import com.miAula.miAula.entities.enums.Permiso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReservaRepository extends JpaRepository<Reserva, Long> {

    @Override
    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "evento.organizador", "solicitud",
            "recursos", "recursos.recurso"})
    Optional<Reserva> findById(Long id);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "recursos", "recursos.recurso"})
    List<Reserva> findByActivoTrue();

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "recursos", "recursos.recurso"})
    List<Reserva> findByActivoFalse();

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "recursos", "recursos.recurso"})
    List<Reserva> findBySolicitante_EmailAndActivoTrue(String email);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "recursos", "recursos.recurso"})
    List<Reserva> findBySolicitante_EmailAndActivoFalse(String email);

    @EntityGraph(attributePaths = {"solicitante", "espacio", "comision", "comision.materia",
            "comision.carrera", "comision.profesor", "evento", "evento.organizador", "solicitud",
            "recursos", "recursos.recurso"})
    Optional<Reserva> findByIdAndSolicitante_Email(Long id, String email);

    @Query("SELECT r FROM Reserva r WHERE r.activo = true AND (r.diaDeFin > :fecha "
            + "OR (r.diaDeFin = :fecha AND r.horaDeFin >= :hora))")
    List<Reserva> findActivasDesde(
            @Param("fecha") LocalDate fecha,
            @Param("hora") LocalTime hora);

    @EntityGraph(attributePaths = {"recursos", "recursos.recurso"})
    @Query("SELECT DISTINCT r FROM Reserva r WHERE r.activo = true AND (r.diaDeFin > :fecha "
            + "OR (r.diaDeFin = :fecha AND r.horaDeFin >= :hora))")
    List<Reserva> findActivasDesdeConRecursos(
            @Param("fecha") LocalDate fecha,
            @Param("hora") LocalTime hora);

    @Query("SELECT r FROM Reserva r WHERE r.activo = true AND r.solicitante.email = :email "
            + "AND (r.diaDeFin > :fecha OR (r.diaDeFin = :fecha AND r.horaDeFin >= :hora))")
    List<Reserva> findActivasDesdeDeUsuario(
            @Param("email") String email,
            @Param("fecha") LocalDate fecha,
            @Param("hora") LocalTime hora);

    @Query("SELECT r FROM Reserva r WHERE r.activo = true AND (r.diaDeFin < :fecha "
            + "OR (r.diaDeFin = :fecha AND r.horaDeFin < :hora))")
    List<Reserva> findTerminadasAntesDe(
            @Param("fecha") LocalDate fecha,
            @Param("hora") LocalTime hora);

    @Query("SELECT r FROM Reserva r WHERE r.solicitante.email = :email "
            + "AND (r.activo = false OR r.diaDeFin < :fecha "
            + "OR (r.diaDeFin = :fecha AND r.horaDeFin < :hora))")
    List<Reserva> findTerminadasAntesDeDeUsuario(
            @Param("email") String email,
            @Param("fecha") LocalDate fecha,
            @Param("hora") LocalTime hora);

    List<Reserva> findByEspacio_IdAndDiaDeLaSemanaAndActivoTrue(Long espacioId, DiaSemana diaDeLaSemana);

    @EntityGraph(attributePaths = {"comision", "evento"})
    List<Reserva> findByEspacio_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long espacioId, LocalDate fecha);

    @EntityGraph(attributePaths = {"espacio", "solicitante"})
    List<Reserva> findByComision_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long comisionId, LocalDate fecha);

    @EntityGraph(attributePaths = {"espacio", "solicitante"})
    List<Reserva> findByEvento_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long eventoId, LocalDate fecha);

    List<Reserva> findBySolicitante_IdAndActivoTrueAndDiaDeFinGreaterThanEqualOrderByDiaDeInicioAsc(
            Long solicitanteId, LocalDate fecha);

    List<Reserva> findByDiaDeLaSemanaAndActivoTrueAndDiaDeInicioLessThanEqualAndDiaDeFinGreaterThanEqual(
            DiaSemana dia, LocalDate fechaFin, LocalDate fechaInicio);

    boolean existsByComision_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long comisionId, LocalDate fecha);

    boolean existsByEvento_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long eventoId, LocalDate fecha);

    boolean existsByEspacio_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long espacioId, LocalDate fecha);

    boolean existsByRecursos_Recurso_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
            Long recursoId, LocalDate fecha);

    @Query("""
            select count(r)
            from Reserva r
            join r.solicitante u
            join u.usuarioRoles ur
            where ur.rol.id = :rolId
              and r.activo = true
              and (
                  r.diaDeFin > :fecha
                  or (r.diaDeFin = :fecha and r.horaDeFin >= :hora)
              )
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
    long countOngoingActiveReservationsByRoleWithoutOtherPermission(
            @Param("rolId") Long rolId,
            @Param("fecha") LocalDate fecha,
            @Param("hora") LocalTime hora,
            @Param("permiso") Permiso permiso);

    List<Reserva> findByActivoTrueAndDiaDeFinBetweenOrderByDiaDeFinAsc(
            LocalDate fechaDesde,
            LocalDate fechaHasta
    );
}
