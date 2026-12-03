import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = (route, state) => {
  const token = localStorage.getItem('jeton');
  const router = inject(Router)

  if (token) {
    return true;
  }

  return router.createUrlTree(['/login'])
};
