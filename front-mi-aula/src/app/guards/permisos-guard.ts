import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { PermisoService } from '../services/permiso-service';

export const permisosGuard: CanActivateFn = (route) => {
  const permisoService = inject(PermisoService);
  const permisosRequeridos: unknown = route.data['permisos'];

  if (
    !Array.isArray(permisosRequeridos) ||
    !permisosRequeridos.every((permiso): permiso is string => typeof permiso === 'string')
  ) {
    console.error('La ruta no define una lista válida de permisos requeridos.');
    return false;
  }

  if (permisosRequeridos.length === 0) {
    return true;
  }

  return permisoService.obtenerPermisosUsuario().pipe(
    map((permisosUsuario) => {
      const tienePermiso = permisosUsuario.some((permiso) =>
        permisosRequeridos.includes(permiso)
      );

      if (!tienePermiso) {
        window.alert('No tenés permiso para acceder a esta página.');
      }

      return tienePermiso;
    }),
    catchError((error) => {
      console.error('No se pudieron verificar los permisos del usuario:', error);
      return of(false);
    })
  );
};
