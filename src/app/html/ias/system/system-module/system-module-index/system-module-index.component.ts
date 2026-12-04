import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { GlobalStorage } from '../../../../../common/storage/global.storage';
import { SystemPath } from '../../system.model';
import { SystemModuleIndexItemComponent } from '../system-module-index-item/system-module-index-item.component';

@Component({
  selector: 'ias-system-module-index',
  imports: [CommonModule, SystemModuleIndexItemComponent],
  templateUrl: './system-module-index.component.html',
  styleUrl: './system-module-index.component.less',
})
export class SystemModuleIndexComponent {
  constructor(
    private router: Router,
    private global: GlobalStorage,
  ) {}

  get display() {
    return this.global.display.module;
  }

  on = {
    shop: () => {
      this.router.navigateByUrl(SystemPath.module_shop);
    },
    road: () => {
      this.router.navigateByUrl(SystemPath.module_road);
    },
    roadsection: () => {
      this.router.navigateByUrl(SystemPath.module_road_section);
    },
    roadpoint: () => {
      this.router.navigateByUrl(SystemPath.module_road_point);
    },
    roadobject: () => {
      this.router.navigateByUrl(SystemPath.module_road_object);
    },
    roadarea: () => {
      this.router.navigateByUrl(SystemPath.module_road_area);
    },
    costmap: () => {
      this.router.navigateByUrl(SystemPath.module_costmap);
    },
    registration: () => {
      this.router.navigateByUrl(SystemPath.module_shop_registration);
    },
    compare: () => {
      this.router.navigateByUrl(SystemPath.module_shop_compare);
    },
    gpstask: () => {
      this.router.navigateByUrl(SystemPath.module_gps_task);
    },
    mobiledevice: () => {
      this.router.navigateByUrl(SystemPath.module_route);
    },
    mobile_device: () => {
      this.router.navigateByUrl(SystemPath.module_mobile_device);
    },
    patrolsection: () => {
      this.router.navigateByUrl(SystemPath.module_patrol_section);
    },
    file: () => {
      this.router.navigateByUrl(SystemPath.module_file);
    },
    security: () => {
      this.router.navigateByUrl(SystemPath.module_security);
    },
    department: () => {
      this.router.navigateByUrl(SystemPath.module_security_department);
    },
    member: () => {
      this.router.navigateByUrl(SystemPath.module_security_member);
    },
  };
}
