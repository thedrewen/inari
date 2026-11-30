import { inject, isDevMode } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

export const devGuard: CanActivateFn = (route, state) => {
    const router = inject(Router);
    return isDevMode() || new RedirectCommand(router.parseUrl('/'));
};
