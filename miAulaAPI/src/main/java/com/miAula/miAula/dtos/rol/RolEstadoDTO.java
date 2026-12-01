package com.miAula.miAula.dtos.rol;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RolEstadoDTO {

    @NotNull
    private Boolean activo;
}
