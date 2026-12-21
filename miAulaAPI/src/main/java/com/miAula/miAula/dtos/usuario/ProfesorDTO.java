package com.miAula.miAula.dtos.usuario;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ProfesorDTO {

    private Long id;
    private String nombre;
    private String apellido;
    private String email;
}
