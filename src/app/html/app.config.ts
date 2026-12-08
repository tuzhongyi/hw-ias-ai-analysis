import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';
import { ConfigRequestService } from '../common/data-core/requests/services/config/config.service';
import { MapHelper } from '../common/helper/map/map.helper';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),
    provideAnimations(),
    // 高德的 key / 安全码 / 样式等静态配置在 assets/config/map.json，
    // 启动时读一次交给 AMapHelper，之后同步取用
    provideAppInitializer(() => {
      let config = inject(ConfigRequestService);
      return config.map
        .then((x) => MapHelper.amap.configure(x))
        .catch(() => undefined);
    }),
    provideToastr({
      positionClass: 'toast-bottom-right',
      timeOut: 1500,
      extendedTimeOut: 1500,
      closeButton: false,
      progressBar: true,
      progressAnimation: 'increasing',
      tapToDismiss: true,
    }),
  ],
};
