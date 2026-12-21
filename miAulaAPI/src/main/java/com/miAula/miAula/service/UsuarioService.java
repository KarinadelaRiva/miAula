package com.miAula.miAula.service;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.miAula.miAula.dtos.usuario.UsuarioAdminUpdateDTO;
import com.miAula.miAula.dtos.usuario.UsuarioCreateDTO;
import com.miAula.miAula.dtos.usuario.ProfesorDTO;
import com.miAula.miAula.dtos.usuario.UsuarioResponseDTO;
import com.miAula.miAula.dtos.usuario.UsuarioUpdateDTO;
import com.miAula.miAula.entities.Rol;
import com.miAula.miAula.entities.Usuario;
import com.miAula.miAula.entities.enums.EstadoSolicitud;
import com.miAula.miAula.entities.enums.Permiso;
import com.miAula.miAula.entities.tablas_intermedias.UsuarioRol;
import com.miAula.miAula.entities.tablas_intermedias.UsuarioRolId;
import com.miAula.miAula.exceptions.ResourceConflictException;
import com.miAula.miAula.exceptions.ResourceNotFoundException;
import com.miAula.miAula.repository.SolicitudRepository;
import com.miAula.miAula.repository.UsuarioRepository;
import com.miAula.miAula.repository.ComisionRepository;
import com.miAula.miAula.repository.EventoRepository;
import com.miAula.miAula.events.PasswordRestablecidaEvent;
import com.miAula.miAula.events.UsuarioCreadoEvent;
import org.springframework.context.ApplicationEventPublisher;

@Service
public class UsuarioService implements UserDetailsService {

    private static final Set<String> CORREOS_PROTEGIDOS = Set.of("admin@gmail.com", "profe@gmail.com");
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String MAYUSCULAS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String MINUSCULAS = "abcdefghijkmnopqrstuvwxyz";
    private static final String NUMEROS = "23456789";
    private static final String SIMBOLOS = "!@#$%&*+-_";
    private static final String CARACTERES_PASSWORD = MAYUSCULAS + MINUSCULAS + NUMEROS + SIMBOLOS;

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final EntityManager entityManager;
    private final ComisionRepository comisionRepository;
    private final EventoRepository eventoRepository;
    private final SolicitudRepository solicitudRepository;
    private final ApplicationEventPublisher eventPublisher;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            EntityManager entityManager,
            ComisionRepository comisionRepository,
            EventoRepository eventoRepository,
            SolicitudRepository solicitudRepository,
            ApplicationEventPublisher eventPublisher) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.entityManager = entityManager;
        this.comisionRepository = comisionRepository;
        this.eventoRepository = eventoRepository;
        this.solicitudRepository = solicitudRepository;
        this.eventPublisher = eventPublisher;
    }

    private UsuarioResponseDTO usuarioToUsuarioResponseDTO(Usuario usuario) {
        return UsuarioResponseDTO.builder()
                .id(usuario.getId())
                .nombre(usuario.getNombre())
                .apellido(usuario.getApellido())
                .email(usuario.getUsername())
                .roles(usuario.getUsuarioRoles().stream()
                    .map(usuarioRol -> usuarioRol.getRol().getNombre().toLowerCase(Locale.ROOT))
                    .toList())
                .activo(usuario.getActivo())
                .build();
    }

    public List<UsuarioResponseDTO> getAllUsuariosDTO() {
        List<Usuario> usuarios = usuarioRepository.findAll();
        return usuarios.stream()
                .map(this::usuarioToUsuarioResponseDTO)
                .toList();
    }

    @Transactional
    public List<UsuarioResponseDTO> obtenerUsuariosActivosDTO() {
        return usuarioRepository.findByActivoTrueOrderByApellidoAscNombreAsc()
                .stream()
                .filter(usuario -> tienePermiso(usuario, Permiso.EVENTO_ME))
                .map(this::usuarioToUsuarioResponseDTO)
                .toList();
    }

    public List<ProfesorDTO> obtenerProfesoresActivos() {
        return usuarioRepository.findActiveUsersByRoleName("profesor")
                .stream()
                .map(usuario -> ProfesorDTO.builder()
                        .id(usuario.getId())
                        .nombre(usuario.getNombre())
                        .apellido(usuario.getApellido())
                        .email(usuario.getEmail())
                        .build())
                .toList();
    }

    public UsuarioResponseDTO obtenerPorEmailDto(String email) {
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con username: " + email));
        return this.usuarioToUsuarioResponseDTO(usuario);
    }

    public Usuario obtenerPorEmail(String email) {
        return usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con username: " + email));
    }

    public List<Usuario> obtenerAdministradoresActivos() {
        return usuarioRepository.findAdministradoresActivos();
    }

    public Usuario obtenerPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
    }

    public UsuarioResponseDTO obtenerPorIdDto(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        return usuarioToUsuarioResponseDTO(usuario);
    }

    public boolean existePorEmail(String email) {
        return usuarioRepository.existsByEmail(email);
    }

    public UsuarioResponseDTO actualizarUsuario(Usuario usuarioActual, UsuarioUpdateDTO dto) {
        // Validar nuevo email si cambia
        if (!dto.getEmail().equals(usuarioActual.getUsername()) &&
                usuarioRepository.existsByEmail(dto.getEmail())) {
            throw new ResourceConflictException("Ya existe un usuario con este email");
        }

        usuarioActual.setNombre(dto.getNombre());
        usuarioActual.setApellido(dto.getApellido());
        usuarioActual.setEmail(dto.getEmail());

        Usuario guardado = usuarioRepository.save(usuarioActual);
        return usuarioToUsuarioResponseDTO(guardado);
    }

    @Transactional
    public UsuarioResponseDTO actualizarUsuarioAdmin(
            Long id,
            UsuarioAdminUpdateDTO dto,
            Long administradorId) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        List<Rol> rolesNuevos = obtenerRoles(dto.getRoles());
        Set<Long> idsRolesNuevos = rolesNuevos.stream()
                .map(Rol::getId)
                .collect(java.util.stream.Collectors.toSet());
        Set<Long> idsRolesActuales = usuario.getUsuarioRoles().stream()
                .map(usuarioRol -> usuarioRol.getRol().getId())
                .collect(java.util.stream.Collectors.toSet());

        if (esCuentaProtegida(usuario) && !idsRolesNuevos.equals(idsRolesActuales)) {
            throw new ResourceConflictException("No se puede modificar el rol de esta cuenta protegida.");
        }

        if (id.equals(administradorId) && !idsRolesNuevos.equals(idsRolesActuales)) {
            throw new ResourceConflictException("No podés cambiar tu propio rol desde la administración de usuarios");
        }

        List<String> conflictosRoles = new ArrayList<>();
        if (tienePermiso(usuario, Permiso.SOLICITUD_CREAR)
                && !tienePermiso(rolesNuevos, Permiso.SOLICITUD_CREAR)
                && solicitudRepository.existsByEstadoAndSolicitante_IdAndActivoTrue(
                        EstadoSolicitud.PENDIENTE, usuario.getId())) {
            conflictosRoles.add(
                    "tiene solicitudes pendientes de aprobación y perdería el permiso "
                            + "'Crear' en Solicitudes");
        }

        if (tienePermiso(usuario, Permiso.COMISION_ME)
                && !tienePermiso(rolesNuevos, Permiso.COMISION_ME)) {
            List<String> comisionesActivas = comisionRepository
                    .findByProfesorIdAndActivoTrue(usuario.getId())
                    .stream()
                    .map(comision -> comision.getCodigo() + " - " + comision.getNombre())
                    .toList();
            if (!comisionesActivas.isEmpty()) {
                conflictosRoles.add(
                        "tiene comisiones activas que requieren el permiso 'Ver mis comisiones': "
                                + String.join(", ", comisionesActivas));
            }
        }

        if (tienePermiso(usuario, Permiso.EVENTO_ME)
                && !tienePermiso(rolesNuevos, Permiso.EVENTO_ME)) {
            List<String> eventosActivos = eventoRepository
                    .findActiveEventNamesByOrganizerId(usuario.getId());
            if (!eventosActivos.isEmpty()) {
                conflictosRoles.add(
                        "tiene eventos activos que requieren el permiso 'Ver mis eventos': "
                                + String.join(", ", eventosActivos));
            }
        }

        if (!conflictosRoles.isEmpty()) {
            throw new ResourceConflictException(
                    "No se pueden cambiar los roles del usuario:", conflictosRoles);
        }

        if (!dto.getEmail().equals(usuario.getEmail()) &&
                usuarioRepository.existsByEmail(dto.getEmail())) {
            throw new ResourceConflictException("Ya existe un usuario con este email");
        }

        usuario.setNombre(dto.getNombre());
        usuario.setApellido(dto.getApellido());
        usuario.setEmail(dto.getEmail());

        for (UsuarioRol usuarioRol : List.copyOf(usuario.getUsuarioRoles())) {
            if (!idsRolesNuevos.contains(usuarioRol.getRol().getId())) {
                usuarioRol.getRol().getUsuarioRoles().remove(usuarioRol);
                usuario.getUsuarioRoles().remove(usuarioRol);
                entityManager.remove(usuarioRol);
            }
        }

        entityManager.flush();

        for (Rol nuevoRol : rolesNuevos) {
            boolean yaAsignado = usuario.getUsuarioRoles().stream()
                    .anyMatch(usuarioRol -> usuarioRol.getRol().getId().equals(nuevoRol.getId()));
            if (!yaAsignado) {
                UsuarioRol nuevaAsignacion = UsuarioRol.builder()
                        .id(new UsuarioRolId(usuario.getId(), nuevoRol.getId()))
                        .usuario(usuario)
                        .rol(nuevoRol)
                        .build();
                usuario.getUsuarioRoles().add(nuevaAsignacion);
                nuevoRol.getUsuarioRoles().add(nuevaAsignacion);
                entityManager.persist(nuevaAsignacion);
            }
        }

        return usuarioToUsuarioResponseDTO(usuario);
    }

    private boolean tienePermiso(Usuario usuario, Permiso permiso) {
        return usuario.getUsuarioRoles().stream()
                .map(UsuarioRol::getRol)
                .anyMatch(rol -> rolTienePermiso(rol, permiso));
    }

    private boolean tienePermiso(List<Rol> roles, Permiso permiso) {
        return roles.stream().anyMatch(rol -> rolTienePermiso(rol, permiso));
    }

    private boolean rolTienePermiso(Rol rol, Permiso permiso) {
        return Boolean.TRUE.equals(rol.getActivo())
                && rol.getPermisos().stream()
                        .anyMatch(rolPermiso -> rolPermiso.getId().getPermiso() == permiso);
    }

    public void desactivarUsuario(Long id, Long administradorId) {
        if (id.equals(administradorId)) {
            throw new ResourceConflictException("No podés eliminar tu propia cuenta desde la administración de usuarios");
        }

        if (Long.valueOf(1L).equals(id)) {
            throw new ResourceConflictException(
                    "No se puede deshabilitar al usuario administrador con ID 1");
        }

        Usuario usuario = obtenerPorId(id);
        validarCuentaProtegida(usuario);
        actualizarEstadoUsuario(usuario, false);
    }

    public void reactivarUsuario(Long id) {
        actualizarEstadoUsuario(obtenerPorId(id), true);
    }

    public void desactivarUsuarioActual(String email) {
        Usuario usuario = obtenerPorEmail(email);
        if (Long.valueOf(1L).equals(usuario.getId())) {
            throw new ResourceConflictException(
                    "No se puede deshabilitar al usuario administrador con ID 1");
        }
        validarCuentaProtegida(usuario);
        actualizarEstadoUsuario(usuario, false);
    }

    private void validarCuentaProtegida(Usuario usuario) {
        if (esCuentaProtegida(usuario)) {
            throw new ResourceConflictException("No se puede deshabilitar esta cuenta protegida.");
        }
    }

    private boolean esCuentaProtegida(Usuario usuario) {
        String email = usuario.getEmail().trim().toLowerCase(Locale.ROOT);
        return CORREOS_PROTEGIDOS.contains(email);
    }

    private void actualizarEstadoUsuario(Usuario usuario, boolean activo) {
        if (!activo) {
            if (comisionRepository.existsByProfesor_IdAndActivoTrue(usuario.getId())) {
                throw new ResourceConflictException(
                        "No se puede deshabilitar al usuario porque tiene comisiones activas");
            }
            if (eventoRepository.existsByOrganizador_IdAndActivoTrue(usuario.getId())) {
                throw new ResourceConflictException(
                        "No se puede deshabilitar al usuario porque tiene eventos activos");
            }
        }
        usuario.setActivo(activo);
        usuarioRepository.save(usuario);
    }

    @Transactional
    public UsuarioResponseDTO crearUsuario(UsuarioCreateDTO dto) {
        if (usuarioRepository.existsByEmail(dto.getEmail())) {
            throw new ResourceConflictException("Ya existe un usuario con este email");
        }

        List<Rol> roles = obtenerRoles(dto.getRoles());

        Usuario usuario = Usuario.builder()
                .nombre(dto.getNombre())
                .apellido(dto.getApellido())
                .email(dto.getEmail())
                .password(passwordEncoder.encode(dto.getPassword()))
                .build();
        Usuario guardado = usuarioRepository.save(usuario);

        for (Rol rol : roles) {
            UsuarioRol usuarioRol = UsuarioRol.builder()
                    .id(new UsuarioRolId(guardado.getId(), rol.getId()))
                    .usuario(guardado)
                    .rol(rol)
                    .build();
            entityManager.persist(usuarioRol);
            guardado.getUsuarioRoles().add(usuarioRol);
            rol.getUsuarioRoles().add(usuarioRol);
        }

        // OBSERVER: publicar el evento de creación del usuario
        eventPublisher.publishEvent(
                new UsuarioCreadoEvent(
                        guardado.getId(),
                        guardado.getNombre(),
                        guardado.getApellido(),
                        guardado.getEmail(),
                        dto.getPassword()
                )
        );

        return usuarioToUsuarioResponseDTO(guardado);
    }

    private List<Rol> obtenerRoles(List<String> nombresRoles) {
        if (nombresRoles == null || nombresRoles.isEmpty()) {
            throw new ResourceConflictException("El usuario debe tener al menos un rol.");
        }

        return nombresRoles.stream()
                .map(nombre -> {
                    if (nombre == null || nombre.isBlank()) {
                        throw new ResourceNotFoundException("No existe el rol: " + nombre);
                    }
                    return nombre.trim().toLowerCase(Locale.ROOT);
                })
                .distinct()
                .map(nombre -> entityManager.createQuery(
                                "select r from Rol r where lower(r.nombre) = :nombre",
                                Rol.class)
                        .setParameter("nombre", nombre)
                        .getResultStream()
                        .findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("No existe el rol: " + nombre)))
                .toList();
    }

    public boolean validarPassword(Usuario usuario, String password) {
        return usuario != null
                && password != null
                && usuario.getPassword() != null
                && passwordEncoder.matches(password, usuario.getPassword());
    }

    @Transactional
    public void actualizarPassword(String email, String nuevaPassword) {
        Usuario usuario = obtenerPorEmail(email);
        usuario.setPassword(passwordEncoder.encode(nuevaPassword));
        usuarioRepository.save(usuario);
    }

    @Transactional
    public void restablecerPassword(Long id) {
        restablecerPassword(id, null);
    }

    @Transactional
    public void restablecerPassword(Long id, Long usuarioId) {
        if (usuarioId != null && id.equals(usuarioId)) {
            throw new ResourceConflictException(
                    "No podés restablecer la clave de tu propia cuenta.");
        }

        Usuario usuario = obtenerPorId(id);
        String passwordTemporal = generarPasswordAleatoria();
        usuario.setPassword(passwordEncoder.encode(passwordTemporal));
        usuarioRepository.save(usuario);
        eventPublisher.publishEvent(new PasswordRestablecidaEvent(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellido(),
                usuario.getEmail(),
                passwordTemporal
        ));
    }

    private String generarPasswordAleatoria() {
        char[] password = new char[24];
        password[0] = elegirCaracter(MAYUSCULAS);
        password[1] = elegirCaracter(MINUSCULAS);
        password[2] = elegirCaracter(NUMEROS);
        password[3] = elegirCaracter(SIMBOLOS);

        for (int i = 4; i < password.length; i++) {
            password[i] = elegirCaracter(CARACTERES_PASSWORD);
        }

        for (int i = password.length - 1; i > 0; i--) {
            int indice = SECURE_RANDOM.nextInt(i + 1);
            char temporal = password[i];
            password[i] = password[indice];
            password[indice] = temporal;
        }

        return new String(password);
    }

    private char elegirCaracter(String caracteres) {
        return caracteres.charAt(SECURE_RANDOM.nextInt(caracteres.length()));
    }
    
    @Override
    @Transactional
    public Usuario loadUserByUsername(String email) {
        Usuario usuario = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));

        cargarPermisosDeRoles(usuario);

        return usuario;
    }

    @Transactional
    public Usuario loadUserById(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));

        cargarPermisosDeRoles(usuario);

        return usuario;
    }


    //fuerza la carga de los permisos del usuario para evitar errores de carga diferida
    private void cargarPermisosDeRoles(Usuario usuario) {
        usuario.getUsuarioRoles().forEach(usuarioRol ->
                usuarioRol.getRol().getPermisos().size());
    }
}
