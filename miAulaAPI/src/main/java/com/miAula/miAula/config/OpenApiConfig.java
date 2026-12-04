package com.miAula.miAula.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.method.HandlerMethod;
import org.springdoc.core.customizers.OperationCustomizer;

@Configuration
public class OpenApiConfig {

    private static final String JWT_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI miAulaOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Mi Aula API")
                        .version("1.0.0")
                        .description("API REST para la gestión de reservas, espacios, recursos y solicitudes de Mi Aula."))
                .components(new Components()
                        .addSecuritySchemes(JWT_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }

    @Bean
    public OperationCustomizer jwtSecurityRequirement() {
        return (operation, handlerMethod) -> {
            if (requiereAutenticacion(handlerMethod)) {
                operation.addSecurityItem(new SecurityRequirement().addList(JWT_SCHEME));
            }
            return operation;
        };
    }

    private boolean requiereAutenticacion(HandlerMethod handlerMethod) {
        return AnnotatedElementUtils.hasAnnotation(handlerMethod.getMethod(), PreAuthorize.class)
                || AnnotatedElementUtils.hasAnnotation(handlerMethod.getBeanType(), PreAuthorize.class);
    }
}
