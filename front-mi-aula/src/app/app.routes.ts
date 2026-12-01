import { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';
import { publicOnlyGuard } from './guards/publicOnly.guard';
import { roleGuard } from './guards/role.guard';

import { Login } from './pages/login/login';
import { Home } from './pages/home/home';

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
    canActivate: [authGuard]
  },

  {
    path: 'solicitud/mis-solicitudes',
    component: MisSolicitudes,
    canActivate: [authGuard]
  },

  {
    path: 'solicitudes',
    component: ListSolicitudes,
    canActivate: [adminGuard]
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
      import('./pages/gestor-reservas/nueva-reserva/nueva-reserva.component')
        .then(m => m.NuevaReservaComponent),
    canActivate: [adminGuard]
  },

  {
    path: 'reservas-todas',
    loadComponent: () =>
      import('./pages/gestor-reservas/gestor-reservas.component')
        .then(m => m.GestorReservasComponent),
    canActivate: [adminGuard]
  },

  {
    path: 'reservas-anteriores',
    loadComponent: () =>
      import('./pages/gestor-reservas/reservas-anteriores/reservas-anteriores.component')
        .then(m => m.ReservasAnterioresComponent),
    canActivate: [adminGuard]
  },

  {
    path: 'mis-reservas',
    loadComponent: () =>
      import('./pages/gestor-reservas/gestor-reservas.component')
        .then(m => m.GestorReservasComponent),
    canActivate: [roleGuard],
    data: { roles: ['profesor'], esProfesor: true }
  },

  {
    path: 'mis-reservas/terminadas',
    loadComponent: () =>
      import('./pages/gestor-reservas/reservas-anteriores/reservas-anteriores.component')
        .then(m => m.ReservasAnterioresComponent),
    canActivate: [roleGuard],
    data: { roles: ['profesor'], esProfesor: true }
  },


  // ============================================================
  // USUARIOS
  // ============================================================

  {
    path: 'gestionUsuarios',
    loadComponent: () =>
      import('./pages/gestion-usuarios/gestion-usuarios')
        .then(m => m.GestionUsuarios),
    canActivate: [adminGuard]
  },

  {
    path: 'gestionUsuarios/registrarUsuario',
    component: RegistrarUsuario,
    canActivate: [adminGuard]
  },

  {
    path: 'gestionUsuarios/administracionUsuarios',
    component: AdministrarUsuario,
    canActivate: [adminGuard]
  },

  {
    path: 'gestion-roles/registrar-rol',
    component: RegistrarRol,
    canActivate: [adminGuard]
  },

  {
    path: 'gestion-roles/administrar-roles',
    component: AdministrarRoles,
    canActivate: [adminGuard]
  },


  // ============================================================
  // CARRERAS
  // ============================================================

  {
    path: 'gestion-carreras/registrar-carrera',
    loadComponent: () =>
      import('./pages/gestion-carreras/registrar-carrera/registrar-carrera')
        .then(m => m.RegistrarCarrera),
    canActivate: [adminGuard]
  },

  {
    path: 'gestion-carreras/administrar-carreras',
    loadComponent: () =>
      import('./pages/gestion-carreras/administrar-carreras/administrar-carreras')
        .then(m => m.AdministrarCarreras),
    canActivate: [adminGuard]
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
      import('./pages/gestion-comisiones/administrar-comisiones/administrar-comisiones')
        .then(m => m.AdministrarComisiones),
    canActivate: [authGuard]
  },

  {
    path: 'gestion-comisiones/registrar-comision',
    loadComponent: () =>
      import('./pages/gestion-comisiones/registrar-comision/registrar-comision')
        .then(m => m.RegistrarComision),
    canActivate: [adminGuard]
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
      import('./pages/gestion-evento/administrar-eventos/administrar-eventos')
        .then(m => m.AdministrarEventos),
    canActivate: [authGuard]
  },

  {
    path: 'gestion-evento/registrar-evento',
    loadComponent: () =>
      import('./pages/gestion-evento/registrar-evento/registrar-evento')
        .then(m => m.RegistrarEvento),
    canActivate: [adminGuard]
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
  canActivate: [adminGuard]
},

{
  path: 'gestion-materia/registrar-materia',
  loadComponent: () =>
    import(
      './pages/gestion-materias/registrar-materias/registrar-materias'
    )
      .then(m => m.RegistrarMateria),
  canActivate: [adminGuard]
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
    canActivate: [adminGuard]
  },

  {
    path: 'espacios/administrar',
    component: AdministrarEspacios,
    canActivate: [adminGuard]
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
    canActivate: [adminGuard]
  },

  {
    path: 'recursos/administrar',
    component: AdministrarRecursos,
    canActivate: [adminGuard]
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