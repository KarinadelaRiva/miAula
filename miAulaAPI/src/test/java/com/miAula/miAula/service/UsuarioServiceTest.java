package com.miAula.miAula.service;

import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.events.PasswordRestablecidaEvent;
import com.miAula.miAula.repository.ComisionRepository;
import com.miAula.miAula.repository.EventoRepository;
import com.miAula.miAula.repository.UsuarioRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UsuarioServiceTest {

    @Test
    void restablecerPasswordActualizaHashYPublicaLaClaveTemporal() {
        UsuarioRepository usuarioRepository = mock(UsuarioRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        ApplicationEventPublisher eventPublisher = mock(ApplicationEventPublisher.class);
        Usuario usuario = Usuario.builder()
                .id(42L)
                .nombre("Ada")
                .apellido("Lovelace")
                .email("ada@example.com")
                .password("hash-anterior")
                .build();

        when(usuarioRepository.findById(42L)).thenReturn(Optional.of(usuario));
        when(passwordEncoder.encode(anyString()))
                .thenAnswer(invocation -> "hash:" + invocation.getArgument(0));

        UsuarioService service = new UsuarioService(
                usuarioRepository,
                passwordEncoder,
                mock(EntityManager.class),
                mock(ComisionRepository.class),
                mock(EventoRepository.class),
                eventPublisher
        );

        service.restablecerPassword(42L);

        ArgumentCaptor<String> passwordCaptor = ArgumentCaptor.forClass(String.class);
        verify(passwordEncoder).encode(passwordCaptor.capture());
        String passwordTemporal = passwordCaptor.getValue();
        assertTrue(passwordTemporal.matches(
                "^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^\\p{L}\\p{N}\\s]).{24}$"
        ));
        assertEquals("hash:" + passwordTemporal, usuario.getPassword());
        assertNotEquals("hash-anterior", usuario.getPassword());

        ArgumentCaptor<PasswordRestablecidaEvent> eventoCaptor =
                ArgumentCaptor.forClass(PasswordRestablecidaEvent.class);
        verify(eventPublisher).publishEvent(eventoCaptor.capture());
        assertEquals(passwordTemporal, eventoCaptor.getValue().passwordTemporal());
        assertEquals("ada@example.com", eventoCaptor.getValue().email());
    }
}
