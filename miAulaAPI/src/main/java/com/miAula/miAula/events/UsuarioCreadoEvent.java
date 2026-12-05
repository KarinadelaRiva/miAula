package com.miAula.miAula.events;

public record UsuarioCreadoEvent(
        Long usuarioId,
        String nombre,
        String apellido,
        String email,
        String passwordTemporal
) {

    @Override
    public String toString() {
        return "UsuarioCreadoEvent{usuarioId=" + usuarioId + "}";
    }
}