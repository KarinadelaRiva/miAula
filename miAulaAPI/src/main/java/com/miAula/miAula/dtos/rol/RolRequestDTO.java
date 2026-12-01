package com.miAula.miAula.dtos.rol;

import com.miAula.miAula.entities.enums.Permiso;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class RolRequestDTO {

    @NotBlank
    @Size(max = 6)
    @Pattern(regexp = "[A-Za-z0-9]{1,6}")
    private String codigo;

    @NotBlank
    @Size(max = 30)
    private String nombre;

    @Size(max = 250)
    private String descripcion;

    @NotEmpty
    private List<@NotNull Permiso> permisos;
}
