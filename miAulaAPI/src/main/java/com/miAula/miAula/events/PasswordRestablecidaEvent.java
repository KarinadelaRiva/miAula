package com.miAula.miAula.events;

public record PasswordRestablecidaEvent(
        Long usuarioId,
        String nombre,
        String apellido,
        String email,
        String passwordTemporal
) {

    @Override
    public String toString() {
        return "PasswordRestablecidaEvent{usuarioId=" + usuarioId + "}";
    }
}
