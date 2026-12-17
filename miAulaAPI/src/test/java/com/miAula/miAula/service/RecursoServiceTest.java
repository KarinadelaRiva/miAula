package com.miAula.miAula.service;

import com.miAula.miAula.dtos.recurso.RecursoResponseDTO;
import com.miAula.miAula.dtos.recurso.RecursoUpdateDTO;
import com.miAula.miAula.entities.Recurso;
import com.miAula.miAula.entities.Reserva;
import com.miAula.miAula.entities.enums.DiaSemana;
import com.miAula.miAula.entities.tablas_intermedias.RecursoReserva;
import com.miAula.miAula.exceptions.ResourceConflictException;
import com.miAula.miAula.repository.RecursoRepository;
import com.miAula.miAula.repository.ReservaRepository;
import com.miAula.miAula.repository.SolicitudRepository;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RecursoServiceTest {

    @Test
    void actualizarEstadoPersistsStatusAndReturnsResponseDto() {
        Long recursoId = 7L;
        Recurso recurso = Recurso.builder()
                .id(recursoId)
                .codigo("PROY01")
                .nombre("Proyector móvil")
                .descripcion("Proyector portátil")
                .cantidad(2)
                .activo(false)
                .build();
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(recursoRepository.save(recurso)).thenReturn(recurso);

        RecursoService service = new RecursoService(
                recursoRepository,
                mock(ReservaRepository.class),
                mock(SolicitudRepository.class)
        );

        RecursoResponseDTO actualizado = service.actualizarEstado(recursoId, true);

        assertEquals(recursoId, actualizado.getId());
        assertEquals("PROY01", actualizado.getCodigo());
        assertEquals("Proyector móvil", actualizado.getNombre());
        assertTrue(actualizado.getActivo());
        verify(recursoRepository).save(recurso);
    }

    @Test
    void actualizarPersistsChangesAndReturnsResponseDto() {
        Long recursoId = 7L;
        Recurso recurso = Recurso.builder()
                .id(recursoId)
                .codigo("PROY01")
                .nombre("Proyector")
                .descripcion("Proyector fijo")
                .cantidad(1)
                .activo(true)
                .build();
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(recursoRepository.existsByCodigo("PROY02")).thenReturn(false);
        when(recursoRepository.existsByNombre("Proyector móvil")).thenReturn(false);
        when(recursoRepository.save(recurso)).thenReturn(recurso);

        RecursoService service = new RecursoService(
                recursoRepository,
                mock(ReservaRepository.class),
                mock(SolicitudRepository.class)
        );

        RecursoResponseDTO actualizado = service.actualizar(RecursoUpdateDTO.builder()
                .id(recursoId)
                .codigo("PROY02")
                .nombre("Proyector móvil")
                .descripcion("Proyector portátil")
                .cantidad(2)
                .build());

        assertEquals(recursoId, actualizado.getId());
        assertEquals("PROY02", actualizado.getCodigo());
        assertEquals("Proyector móvil", actualizado.getNombre());
        assertEquals("Proyector portátil", actualizado.getDescripcion());
        assertEquals(2, actualizado.getCantidad());
        assertTrue(actualizado.getActivo());
        verify(recursoRepository).save(recurso);
    }

    @Test
    void noPermiteReducirCantidadPorDebajoDeReservasFuturasConcurrentes() {
        Long recursoId = 7L;
        Recurso recurso = recursoActual(recursoId, 5);
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        ReservaRepository reservaRepository = mock(ReservaRepository.class);
        LocalDate primerLunesFuturo = LocalDate.now()
                .with(TemporalAdjusters.next(DayOfWeek.MONDAY));
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(reservaRepository.findActivasDesdeConRecursos(any(LocalDate.class), any(LocalTime.class)))
                .thenReturn(List.of(
                        reservaConRecurso(recursoId, primerLunesFuturo, LocalTime.of(9, 0), LocalTime.of(11, 0), 2),
                        reservaConRecurso(recursoId, primerLunesFuturo, LocalTime.of(10, 0), LocalTime.of(12, 0), 2)
                ));

        RecursoService service = crearServicio(recursoRepository, reservaRepository);

        ResourceConflictException exception = assertThrows(
                ResourceConflictException.class,
                () -> service.actualizar(actualizacionCantidad(recursoId, 3))
        );
        assertEquals("RECURSO_CANTIDAD_RESERVADA", exception.getCodigo());
        assertEquals(5, recurso.getCantidad());
        verify(recursoRepository, never()).save(recurso);
    }

    @Test
    void permiteReducirCantidadCuandoLasReservasNoSeSuperponen() {
        Long recursoId = 7L;
        Recurso recurso = recursoActual(recursoId, 5);
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        ReservaRepository reservaRepository = mock(ReservaRepository.class);
        LocalDate primerLunesFuturo = LocalDate.now()
                .with(TemporalAdjusters.next(DayOfWeek.MONDAY));
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(reservaRepository.findActivasDesdeConRecursos(any(LocalDate.class), any(LocalTime.class)))
                .thenReturn(List.of(
                        reservaConRecurso(recursoId, primerLunesFuturo, LocalTime.of(9, 0), LocalTime.of(10, 0), 2),
                        reservaConRecurso(recursoId, primerLunesFuturo, LocalTime.of(10, 0), LocalTime.of(11, 0), 2)
                ));
        when(recursoRepository.save(recurso)).thenReturn(recurso);

        RecursoService service = crearServicio(recursoRepository, reservaRepository);

        RecursoResponseDTO actualizado = service.actualizar(actualizacionCantidad(recursoId, 2));

        assertEquals(2, actualizado.getCantidad());
        verify(recursoRepository).save(recurso);
    }

    @Test
    void allowsExplicitReductionOverrideWhenReservationsWouldBeAffected() {
        Long recursoId = 7L;
        Recurso recurso = recursoActual(recursoId, 5);
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        ReservaRepository reservaRepository = mock(ReservaRepository.class);
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(recursoRepository.save(recurso)).thenReturn(recurso);

        RecursoService service = crearServicio(recursoRepository, reservaRepository);

        RecursoResponseDTO actualizado = service.actualizar(actualizacionCantidad(recursoId, 3), true);

        assertEquals(3, actualizado.getCantidad());
        verify(recursoRepository).save(recurso);
        verify(reservaRepository, never())
                .findActivasDesdeConRecursos(any(LocalDate.class), any(LocalTime.class));
    }

    @Test
    void deshabilitarRejectsResourcesUsedByActiveCurrentOrFutureReservations() {
        Long recursoId = 7L;
        Recurso recurso = Recurso.builder().id(recursoId).activo(true).build();
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        ReservaRepository reservaRepository = mock(ReservaRepository.class);
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(reservaRepository.existsByRecursos_Recurso_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
                recursoId, LocalDate.now())).thenReturn(true);

        RecursoService service = new RecursoService(
                recursoRepository,
                reservaRepository,
                mock(SolicitudRepository.class)
        );

        assertThrows(ResourceConflictException.class, () -> service.deshabilitar(recursoId));

        assertTrue(recurso.getActivo());
        verify(recursoRepository, never()).save(recurso);
    }

    @Test
    void estadoEndpointAlsoRejectsDisablingResourcesUsedByCurrentOrFutureReservations() {
        Long recursoId = 7L;
        Recurso recurso = Recurso.builder().id(recursoId).activo(true).build();
        RecursoRepository recursoRepository = mock(RecursoRepository.class);
        ReservaRepository reservaRepository = mock(ReservaRepository.class);
        when(recursoRepository.findById(recursoId)).thenReturn(Optional.of(recurso));
        when(reservaRepository.existsByRecursos_Recurso_IdAndActivoTrueAndDiaDeFinGreaterThanEqual(
                recursoId, LocalDate.now())).thenReturn(true);

        RecursoService service = new RecursoService(
                recursoRepository,
                reservaRepository,
                mock(SolicitudRepository.class)
        );

        assertThrows(
                ResourceConflictException.class,
                () -> service.actualizarEstado(recursoId, false)
        );

        assertTrue(recurso.getActivo());
        verify(recursoRepository, never()).save(recurso);
    }

    private Recurso recursoActual(Long id, int cantidad) {
        return Recurso.builder()
                .id(id)
                .codigo("PROY01")
                .nombre("Proyector")
                .descripcion("Proyector portátil")
                .cantidad(cantidad)
                .activo(true)
                .build();
    }

    private RecursoUpdateDTO actualizacionCantidad(Long id, int cantidad) {
        return RecursoUpdateDTO.builder()
                .id(id)
                .codigo("PROY01")
                .nombre("Proyector")
                .descripcion("Proyector portátil")
                .cantidad(cantidad)
                .build();
    }

    private Reserva reservaConRecurso(
            Long recursoId,
            LocalDate fechaInicio,
            LocalTime horaInicio,
            LocalTime horaFin,
            int cantidad) {
        Recurso recurso = Recurso.builder().id(recursoId).build();
        RecursoReserva recursoReserva = RecursoReserva.builder()
                .recurso(recurso)
                .cantidadReservada(cantidad)
                .build();
        return Reserva.builder()
                .activo(true)
                .diaDeLaSemana(DiaSemana.LUNES)
                .diaDeInicio(fechaInicio)
                .diaDeFin(fechaInicio.plusWeeks(2))
                .horaDeInicio(horaInicio)
                .horaDeFin(horaFin)
                .recursos(List.of(recursoReserva))
                .build();
    }

    private RecursoService crearServicio(
            RecursoRepository recursoRepository,
            ReservaRepository reservaRepository) {
        return new RecursoService(
                recursoRepository,
                reservaRepository,
                mock(SolicitudRepository.class)
        );
    }
}
