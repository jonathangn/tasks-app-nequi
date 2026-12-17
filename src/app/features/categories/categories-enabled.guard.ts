import { inject } from '@angular/core';
import { Router, type CanMatchFn } from '@angular/router';
import { RemoteConfigService } from '../../core/remote-config.service';

export const categoriesEnabledGuard: CanMatchFn = () => {
  const remoteConfig = inject(RemoteConfigService);
  return remoteConfig.categoriesEnabled() ? true : inject(Router).parseUrl('/tasks');
};
