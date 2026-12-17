package com.miAula.miAula.exceptions;

import java.util.List;

public class ResourceConflictException extends RuntimeException {
    private final List<String> errores;
    private final String codigo;

    public ResourceConflictException(String message) {
        this(message, List.of(), null);
    }

    public ResourceConflictException(String message, List<String> errores) {
        this(message, errores, null);
    }

    public ResourceConflictException(String message, String codigo) {
        this(message, List.of(), codigo);
    }

    private ResourceConflictException(String message, List<String> errores, String codigo) {
        super(message);
        this.errores = List.copyOf(errores);
        this.codigo = codigo;
    }

    public List<String> getErrores() {
        return errores;
    }

    public String getCodigo() {
        return codigo;
    }
}
