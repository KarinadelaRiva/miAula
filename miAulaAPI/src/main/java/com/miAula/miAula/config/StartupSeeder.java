package com.miAula.miAula.config;

import com.miAula.miAula.entities.Rol;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.Permiso;
import com.miAula.miAula.entities.tablas_intermedias.RolPermiso;
import com.miAula.miAula.entities.tablas_intermedias.RolPermisoId;
import com.miAula.miAula.entities.tablas_intermedias.UsuarioRol;
import com.miAula.miAula.entities.tablas_intermedias.UsuarioRolId;
import com.miAula.miAula.repository.UsuarioRepository;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.EnumSet;
import java.util.Set;

@Component
public class StartupSeeder implements ApplicationRunner {

    private static final String ADMIN_ROLE_CODE = "ADMIN";
    private static final String PROFESSOR_ROLE_CODE = "PROFE";
    private static final String PROFESSOR_EMAIL = "profe@gmail.com";
    private static final Set<Permiso> ADMIN_EXCLUDED_PERMISSIONS = Set.of(
            Permiso.COMISION_ME,
            Permiso.EVENTO_ME,
            Permiso.RESERVA_ME,
            Permiso.SOLICITUD_ME,
            Permiso.SOLICITUD_CREAR);
    private static final Set<Permiso> PROFESSOR_PERMISSIONS = Set.of(
            Permiso.COMISION_ME,
            Permiso.EVENTO_ME,
            Permiso.RESERVA_ME,
            Permiso.SOLICITUD_ME,
            Permiso.SOLICITUD_CREAR);

    private final EntityManager entityManager;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    public StartupSeeder(
            EntityManager entityManager,
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            @Value("${MIAULA_ADMIN_EMAIL:admin@gmail.com}") String adminEmail,
            @Value("${MIAULA_ADMIN_PASSWORD:admin}") String adminPassword) {
        this.entityManager = entityManager;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Long roleCount = entityManager.createQuery(
                        "select count(r) from Rol r",
                        Long.class)
                .getSingleResult();

        if (roleCount == 0) {
            Rol adminRole = Rol.builder()
                    .nombre("administrador")
                    .codigo(ADMIN_ROLE_CODE)
                    .descripcion("Rol de administración")
                    .build();
            entityManager.persist(adminRole);
            entityManager.flush();

            entityManager.persist(Rol.builder()
                    .nombre("profesor")
                    .codigo("PROFE")
                    .descripcion("Rol de profesor")
                    .build());
            entityManager.flush();
        }

        Rol adminRole = entityManager.createQuery(
                        "select r from Rol r where r.codigo = :code",
                        Rol.class)
                .setParameter("code", ADMIN_ROLE_CODE)
                .getResultStream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "No se puede crear el administrador: no existe el rol con código " + ADMIN_ROLE_CODE));

        EnumSet<Permiso> adminPermissions = EnumSet.allOf(Permiso.class);
        adminPermissions.removeAll(ADMIN_EXCLUDED_PERMISSIONS);
        asignarPermisosSiNoTiene(adminRole, adminPermissions);

        Rol professorRole = entityManager.createQuery(
                        "select r from Rol r where r.codigo = :code",
                        Rol.class)
                .setParameter("code", PROFESSOR_ROLE_CODE)
                .getResultStream()
                .findFirst()
                .orElseThrow(() -> new IllegalStateException(
                        "No se puede crear el usuario profesor: no existe el rol con código "
                                + PROFESSOR_ROLE_CODE));
        asignarPermisosSiNoTiene(professorRole, PROFESSOR_PERMISSIONS);

        Long professorCount = entityManager.createQuery(
                        "select count(ur) from UsuarioRol ur where ur.rol.id = :roleId",
                        Long.class)
                .setParameter("roleId", professorRole.getId())
                .getSingleResult();

        if (professorCount == 0) {
            if (usuarioRepository.findByEmail(PROFESSOR_EMAIL).isPresent()) {
                throw new IllegalStateException(
                        "No se puede crear el usuario profesor: ya existe un usuario con el email "
                                + PROFESSOR_EMAIL + " pero no tiene asignado el rol profesor.");
            }

            Usuario professor = usuarioRepository.save(Usuario.builder()
                    .email(PROFESSOR_EMAIL)
                    .nombre("profe")
                    .apellido("profe")
                    .password(passwordEncoder.encode("profe"))
                    .build());

            UsuarioRol usuarioRolProfesor = UsuarioRol.builder()
                    .id(new UsuarioRolId(professor.getId(), professorRole.getId()))
                    .usuario(professor)
                    .rol(professorRole)
                    .build();

            professor.getUsuarioRoles().add(usuarioRolProfesor);
            professorRole.getUsuarioRoles().add(usuarioRolProfesor);
            entityManager.persist(usuarioRolProfesor);
        }

        Long adminCount = entityManager.createQuery(
                        "select count(ur) from UsuarioRol ur where ur.rol.id = :roleId",
                        Long.class)
                .setParameter("roleId", adminRole.getId())
                .getSingleResult();

        if (adminCount > 0) {
            return;
        }

        if (adminEmail.isBlank() || adminPassword.isBlank()) {
            throw new IllegalStateException(
                    "No se puede crear el administrador: definí las variables de entorno "
                            + "MIAULA_ADMIN_EMAIL y MIAULA_ADMIN_PASSWORD.");
        }

        String normalizedAdminEmail = adminEmail.trim();
        if (usuarioRepository.findByEmail(normalizedAdminEmail).isPresent()) {
            throw new IllegalStateException(
                    "No se puede crear el administrador: ya existe un usuario con el email " + normalizedAdminEmail
                            + " pero no tiene asignado el rol administrador.");
        }

        Usuario admin = usuarioRepository.save(Usuario.builder()
                .email(normalizedAdminEmail)
                .nombre("admin")
                .apellido("admin")
                .password(passwordEncoder.encode(adminPassword))
                .build());

        UsuarioRol usuarioRol = UsuarioRol.builder()
                .id(new UsuarioRolId(admin.getId(), adminRole.getId()))
                .usuario(admin)
                .rol(adminRole)
                .build();

        admin.getUsuarioRoles().add(usuarioRol);
        adminRole.getUsuarioRoles().add(usuarioRol);
        entityManager.persist(usuarioRol);
    }

    private void asignarPermisosSiNoTiene(Rol rol, Set<Permiso> permisos) {
        if (!rol.getPermisos().isEmpty()) {
            return;
        }

        for (Permiso permiso : permisos) {
            rol.getPermisos().add(RolPermiso.builder()
                    .id(new RolPermisoId(rol.getId(), permiso))
                    .rol(rol)
                    .build());
        }
    }
}
