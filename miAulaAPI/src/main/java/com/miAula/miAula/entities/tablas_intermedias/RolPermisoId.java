package com.miAula.miAula.entities.tablas_intermedias;

import com.miAula.miAula.entities.enums.Permiso;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.*;

import java.io.Serializable;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class RolPermisoId implements Serializable {

    private Long rolId;

    @Enumerated(EnumType.STRING)
    @Column(name = "permiso", nullable = false, length = 64, columnDefinition = "varchar(64)")
    private Permiso permiso;
}
