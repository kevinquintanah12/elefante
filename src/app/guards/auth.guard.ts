import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async () => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const autorizado =
    await authService.estaAutenticado();

  if (autorizado) {
    return true;
  }

  return router.createUrlTree(['/admin/login']);

};