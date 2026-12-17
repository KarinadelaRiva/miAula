package com.miAula.miAula.service;

import com.miAula.miAula.entities.Carrera;
import com.miAula.miAula.entities.Materia;
import com.miAula.miAula.exceptions.ResourceConflictException;
import com.miAula.miAula.repository.CarreraMateriaRepository;
import com.miAula.miAula.repository.ComisionRepository;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CarreraMateriaServiceTest {

    private static final Long CARRERA_ID = 10L;
    private static final Long MATERIA_ID = 20L;

    @Test
    void doesNotRemoveAssociationWhenTheCareerSubjectPairHasActiveCommissions() {
        CarreraMateriaRepository carreraMateriaRepository = mock(CarreraMateriaRepository.class);
        ComisionRepository comisionRepository = mock(ComisionRepository.class);
        CarreraService carreraService = mock(CarreraService.class);
        MateriaService materiaService = mock(MateriaService.class);

        when(carreraService.obtenerPorId(CARRERA_ID)).thenReturn(mock(Carrera.class));
        when(materiaService.obtenerPorId(MATERIA_ID)).thenReturn(mock(Materia.class));
        when(carreraMateriaRepository.existsByCarrera_IdAndMateria_Id(CARRERA_ID, MATERIA_ID))
                .thenReturn(true);
        when(comisionRepository.existsByCarrera_IdAndMateria_IdAndActivoTrue(CARRERA_ID, MATERIA_ID))
                .thenReturn(true);

        CarreraMateriaService service = new CarreraMateriaService(
                carreraMateriaRepository,
                comisionRepository,
                carreraService,
                materiaService
        );

        assertThrows(
                ResourceConflictException.class,
                () -> service.eliminarMateriaDeCarrera(CARRERA_ID, MATERIA_ID)
        );

        verify(carreraMateriaRepository, never())
                .deleteByCarrera_IdAndMateria_Id(CARRERA_ID, MATERIA_ID);
    }

    @Test
    void removesAssociationWhenTheCareerSubjectPairHasNoActiveCommissions() {
        CarreraMateriaRepository carreraMateriaRepository = mock(CarreraMateriaRepository.class);
        ComisionRepository comisionRepository = mock(ComisionRepository.class);
        CarreraService carreraService = mock(CarreraService.class);
        MateriaService materiaService = mock(MateriaService.class);

        when(carreraService.obtenerPorId(CARRERA_ID)).thenReturn(mock(Carrera.class));
        when(materiaService.obtenerPorId(MATERIA_ID)).thenReturn(mock(Materia.class));
        when(carreraMateriaRepository.existsByCarrera_IdAndMateria_Id(CARRERA_ID, MATERIA_ID))
                .thenReturn(true);
        when(comisionRepository.existsByCarrera_IdAndMateria_IdAndActivoTrue(CARRERA_ID, MATERIA_ID))
                .thenReturn(false);

        CarreraMateriaService service = new CarreraMateriaService(
                carreraMateriaRepository,
                comisionRepository,
                carreraService,
                materiaService
        );

        assertDoesNotThrow(() -> service.eliminarMateriaDeCarrera(CARRERA_ID, MATERIA_ID));

        verify(carreraMateriaRepository)
                .deleteByCarrera_IdAndMateria_Id(CARRERA_ID, MATERIA_ID);
    }
}
