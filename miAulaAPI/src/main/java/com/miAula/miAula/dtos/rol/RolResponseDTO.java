package com.miAula.miAula.dtos.rol;

import com.miAula.miAula.entities.enums.Permiso;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Builder 
@Getter 
@Setter 
public class RolResponseDTO {
    private Long id;
    private String codigo;
    private String nombre;
    private String descripcion;
    private Boolean activo;
    private List<Permiso> permisos;
}
