package com.miAula.miAula.security.jwt;

import com.miAula.miAula.service.UsuarioService;
import com.miAula.miAula.entities.Usuario;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.AllArgsConstructor;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@AllArgsConstructor
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        try {

            // Obtenemos el header "Authorization" del request
            final String authHeader = request.getHeader("Authorization");

            // Verificamos si el header es nulo o no empieza con "Bearer "
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                filterChain.doFilter(request, response);
                return; // No hay token, dejamos que el resto de la cadena siga
            }

            // Extraemos el token sin el prefijo "Bearer "
            String token = authHeader.substring(7);

            Long userId = jwtService.extractUserId(token);

            if (SecurityContextHolder.getContext().getAuthentication() == null) {

                // Cargamos los datos del usuario desde base de datos
                Usuario usuario = userDetailsService.loadUserById(userId);

                // Verificamos si el token es válido
                if (jwtService.isTokenValid(token, usuario)) {

                    // Creamos el token de autenticación de Spring
                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                    usuario,
                                    null,
                                    usuario.getAuthorities()
                            );

                    // Cargamos información adicional del request
                    authToken.setDetails(
                            new WebAuthenticationDetailsSource().buildDetails(request)
                    );

                    // Establecemos el usuario autenticado en el contexto de Spring
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }

            // Continuamos la cadena de filtros
            filterChain.doFilter(request, response);
        }
        catch (io.jsonwebtoken.JwtException | NumberFormatException | UsernameNotFoundException e) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().write("Token JWT invalido o expirado.");
        }

    }
    
}
