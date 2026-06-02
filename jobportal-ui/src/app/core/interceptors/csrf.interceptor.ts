import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap } from 'rxjs/operators';

import { CsrfService } from '../services/csrf.service';

const UNSAFE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  const csrfService = inject(CsrfService);

  if (!UNSAFE_METHODS.includes(req.method)) {
    return next(req);
  }

  if (req.url.includes('/csrf-token/public')) {
    return next(req);
  }

  return csrfService.getHeader().pipe(
    switchMap(({ headerName, token }) => {
      const headers = req.headers.set(headerName, token);
      return next(req.clone({ headers }));
    })
  );
};
