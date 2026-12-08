package com.miAula.miAula.exceptions;

import java.util.List;

public class ResourceConflictException extends RuntimeException {
    private final List<String> errores;

    public ResourceConflictException(String message) {
        this(message, List.of());
    }

    public ResourceConflictException(String message, List<String> errores) {
        super(message);
        this.errores = List.copyOf(errores);
    }

    public List<String> getErrores() {
        return errores;
    }
}
