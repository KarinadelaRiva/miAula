import { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';
import { publicOnlyGuard } from './guards/publicOnly.guard';

import { Login } from './pages/login/login';
import { Home } from './pages/home/home';
import { AccesoDenegado } from './pages/acceso-denegado/acceso-denegado';

import { Nueva } from './pages/solicitud/nueva/nueva';
import { MisSolicitudes } from './pages/solicitud/mis-solicitudes/mis-solicitudes';
import { ListSolicitudes } from './pages/solicitud/list-solicitudes/list-solicitudes';

import { RegistrarUsuario } from './pages/gestion-usuarios/registrar-usuario/registrar-usuario';
import { AdministrarUsuario } from './pages/gestion-usuarios/administrar-usuario/administrar-usuario';

import { RegistrarEspacio } from './pages/gestor-espacios/registrar-espacio/registrar-espacio';
import { AdministrarEspacios } from './pages/gestor-espacios/administrar-espacios/administrar-espacios';

import { RegistrarRecurso } from './pages/gestor-recursos/registrar-recurso/registrar-recurso';
import { AdministrarRecursos } from './pages/gestor-recursos/administrar-recursos/administrar-recursos';
import { RegistrarRol } from './pages/gestion-roles/registrar-rol/registrar-rol';
import { AdministrarRoles } from './pages/gestion-roles/administrar-roles/administrar-roles';
import { permisosGuard } from './guards/permisos-guard';



export const routes: Routes = [

  // ============================================================
  // INICIO
  // ============================================================

  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },

  {
    path: 'login',
    component: Login,
    canActivate: [publicOnlyGuard]
  },

  {
    path: 'home',
    component: Home,
    canActivate: [publicOnlyGuard]
  },

  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component')
        .then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },

  {
    path: 'acceso-denegado',
    component: AccesoDenegado,
    canActivate: [authGuard]
  },

  {
    path: 'perfil',
    loadComponent: () =>
      import('./pages/perfil/perfil.component')
        .then(m => m.PerfilComponent),
    canActivate: [authGuard]
  },


  // ============================================================
  // SOLICITUDES
  // ============================================================

  {
    path: 'solicitud/nueva',
    component: Nueva,
    canActivate: [permisosGuard],
    data: { permisos: ['SOLICITUD_CREAR'] }
  },

  {
    path: 'solicitud/mis-solicitudes',
    component: MisSolicitudes,
    canActivate: [permisosGuard],
    data: { permisos: ['SOLICITUD_ME'] }
  },

  {
    path: 'solicitudes',
    component: ListSolicitudes,
    canActivate: [permisosGuard],
    data: { permisos: ['SOLICITUD_BDD'] }
  },


  // ============================================================
  // AGENDA Y RESERVAS
  // ============================================================

  {
    path: 'agenda',
    loadComponent: () =>
      import('./pages/calendario/calendario.component')
        .then(m => m.CalendarioComponent)
  },

  {
    path: 'reservas-todas/nueva',
    loadComponent: () =>
      import('./pages/reservas/nueva-reserva/nueva-reserva.component')
        .then(m => m.NuevaReservaComponent),
    canActivate: [permisosGuard],
    data: { permisos: ['RESERVA_CREAR'] }
  },

  {
    path: 'reservas-todas',
    loadComponent: () =>
      import('./pages/reservas/gestor-reservas.component')
        .then(m => m.GestorReservasComponent),
    canActivate: [permisosGuard],
    data: { permisos: ['RESERVA_BDD'] }
  },

  {
    path: 'mis-reservas',
    loadComponent: () =>
      import('./pages/reservas/mis-reservas/mis-reservas.component')
        .then(m => m.MisReservasComponent),
    canActivate: [permisosGuard],
    data: { permisos: ['RESERVA_ME'] }
  },

  {
    path: 'mis-reservas/terminadas',
    loadComponent: () =>
      import('./pages/reservas/mis-reservas/reservas-terminadas.component')
        .then(m => m.ReservasTerminadasComponent),
    canActivate: [permisosGuard],
    data: { permisos: ['RESERVA_ME'] }
  },


  // ============================================================
  // USUARIOS
  // ============================================================


  {
    path: 'gestionUsuarios/registrarUsuario',
    component: RegistrarUsuario,
    canActivate: [permisosGuard],
    data: { permisos: ['USUARIO_CREAR'] }
  },

  {
    path: 'gestionUsuarios/administracionUsuarios',
    component: AdministrarUsuario,
    canActivate: [permisosGuard],
    data: { permisos: ['USUARIO_BDD'] }
  },



  // ============================================================
  // ROLES
  // ============================================================

  {
    path: 'gestion-roles/registrar-rol',
    component: RegistrarRol,
    canActivate: [permisosGuard],
    data: { permisos: ['ROL_CREAR'] }
  },

  {
    path: 'gestion-roles/administrar-roles',
    component: AdministrarRoles,
    canActivate: [permisosGuard],
    data: { permisos: ['ROL_BDD'] }
  },


  // ============================================================
  // CARRERAS
  // ============================================================

  {
    path: 'gestion-carreras/registrar-carrera',
    loadComponent: () =>
      import('./pages/gestion-carreras/registrar-carrera/registrar-carrera')
        .then(m => m.RegistrarCarrera),
    canActivate: [permisosGuard],
    data: { permisos: ['CARRERA_CREAR'] }
  },

  {
    path: 'gestion-carreras/administrar-carreras',
    loadComponent: () =>
      import('./pages/gestion-carreras/administrar-carreras/administrar-carreras')
        .then(m => m.AdministrarCarreras),
    canActivate: [permisosGuard],
    data: { permisos: ['CARRERA_BDD'] }
  },


  // ============================================================
  // COMISIONES
  // ============================================================

  {
    path: 'gestion-comisiones',
    redirectTo: 'gestion-comisiones/administrar-comisiones',
    pathMatch: 'full'
  },

  {
    path: 'gestion-comisiones/administrar-comisiones',
    loadComponent: () =>
      import('./pages/comisiones/administrar-comisiones/administrar-comisiones')
        .then(m => m.AdministrarComisiones),
    canActivate: [permisosGuard],
    data: { permisos: ['COMISION_BDD'] }
  },

  {
    path: 'gestion-comisiones/mis-comisiones',
    loadComponent: () =>
      import('./pages/comisiones/mis-comisiones/mis-comisiones')
        .then(m => m.MisComisiones),
    canActivate: [permisosGuard],
    data: { permisos: ['COMISION_ME'] }
  },

  {
    path: 'gestion-comisiones/registrar-comision',
    loadComponent: () =>
      import('./pages/comisiones/registrar-comision/registrar-comision')
        .then(m => m.RegistrarComision),
    canActivate: [permisosGuard],
    data: { permisos: ['COMISION_CREAR'] }
  },


  // ============================================================
  // EVENTOS
  // ============================================================

  {
    path: 'gestion-evento',
    redirectTo: 'gestion-evento/administrar-eventos',
    pathMatch: 'full'
  },

  {
    path: 'gestion-evento/administrar-eventos',
    loadComponent: () =>
      import('./pages/eventos/administrar-eventos/administrar-eventos')
        .then(m => m.AdministrarEventos),
    canActivate: [permisosGuard],
    data: { permisos: ['EVENTO_BDD'] }
  },

  {
    path: 'mis-eventos',
    loadComponent: () =>
      import('./pages/eventos/mis-eventos/mis-eventos')
        .then(m => m.MisEventos),
    canActivate: [permisosGuard],
    data: { permisos: ['EVENTO_ME'] }
  },

  {
    path: 'gestion-evento/registrar-evento',
    loadComponent: () =>
      import('./pages/eventos/registrar-evento/registrar-evento')
        .then(m => m.RegistrarEvento),
    canActivate: [permisosGuard],
    data: { permisos: ['EVENTO_CREAR'] }
  },

// ============================================================
// MATERIAS
// ============================================================

{
  path: 'gestion-materia',
  redirectTo: 'gestion-materia/administrar-materias',
  pathMatch: 'full'
},

{
  path: 'gestion-materia/administrar-materias',
  loadComponent: () =>
    import(
      './pages/gestion-materias/administrar-materias/administrar-materias'
    )
      .then(m => m.AdministrarMaterias),
  canActivate: [permisosGuard],
  data: { permisos: ['MATERIA_BDD'] }
},

{
  path: 'gestion-materia/registrar-materia',
  loadComponent: () =>
    import(
      './pages/gestion-materias/registrar-materias/registrar-materias'
    )
      .then(m => m.RegistrarMateria),
  canActivate: [permisosGuard],
  data: { permisos: ['MATERIA_CREAR'] }
},

  // ============================================================
  // ESPACIOS
  // ============================================================

  {
    path: 'espacios',
    redirectTo: 'espacios/administrar',
    pathMatch: 'full'
  },

  {
    path: 'espacios/registrar',
    component: RegistrarEspacio,
    canActivate: [permisosGuard],
    data: { permisos: ['ESPACIO_CREAR'] }
  },

  {
    path: 'espacios/administrar',
    component: AdministrarEspacios,
    canActivate: [permisosGuard],
    data: { permisos: ['ESPACIO_BDD'] }
  },


  // ============================================================
  // RECURSOS
  // ============================================================

  {
    path: 'recursos',
    redirectTo: 'recursos/administrar',
    pathMatch: 'full'
  },

  {
    path: 'recursos/registrar',
    component: RegistrarRecurso,
    canActivate: [permisosGuard],
    data: { permisos: ['RECURSO_CREAR'] }
  },

  {
    path: 'recursos/administrar',
    component: AdministrarRecursos,
    canActivate: [permisosGuard],
    data: { permisos: ['RECURSO_BDD'] }
  },


  // ============================================================
  // OTRAS PÁGINAS
  // ============================================================

  {
    path: 'leer-mas',
    loadComponent: () =>
      import('./pages/leer-mas/leer-mas')
        .then(m => m.LeerMas)
  },

  {
    path: 'coming-soon',
    loadComponent: () =>
      import('./pages/coming-soon/coming-soon')
        .then(m => m.ComingSoon)
  },


  // ============================================================
  // RUTA DESCONOCIDA
  // ============================================================

  {
    path: '**',
    redirectTo: '/home'
  }

];