package com.miAula.miAula.repository;

import com.miAula.miAula.entities.Notificacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificacionRepository extends JpaRepository<Notificacion, Long> {

    List<Notificacion> findByDestinatario_IdOrderByFechaCreacionDesc(Long destinatarioId);

    List<Notificacion> findByDestinatario_IdAndLeidaFalseOrderByFechaCreacionDesc(
            Long destinatarioId
    );

    long countByDestinatario_IdAndLeidaFalse(Long destinatarioId);

    boolean existsByClaveUnica(String claveUnica);
}