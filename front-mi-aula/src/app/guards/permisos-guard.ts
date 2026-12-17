import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { PermisoService } from '../services/permiso-service';

export const permisosGuard: CanActivateFn = (route) => {
  const permisoService = inject(PermisoService);
  const router = inject(Router);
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

      return tienePermiso ? true : router.createUrlTree(['/acceso-denegado']);
    }),
    catchError((error) => {
      console.error('No se pudieron verificar los permisos del usuario:', error);
      return of(false);
    })
  );
};
