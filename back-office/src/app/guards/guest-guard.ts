import { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { inject } from '@angular/core';

export const guestGuard: CanActivateFn = (route, state) => {
  const token = localStorage.getItem('jeton');
  const router = inject(Router)

  if (!token) {
    return true;
  }

  return router.createUrlTree(['/signalements'])
};
