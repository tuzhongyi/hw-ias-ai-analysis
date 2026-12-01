import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, OnInit, inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, filter } from 'rxjs';
import { LocalStorage } from '../../../../../common/storage/local.storage';
import { RouteTool } from '../../../../../common/tools/route-tool/route.tool';
import { ContentHeaderComponent } from '../../../share/header/content-header/content-header.component';

@Component({
  selector: 'ias-system-task',
  imports: [RouterOutlet, CommonModule, ContentHeaderComponent],
  templateUrl: './system-task.component.html',
  styleUrl: './system-task.component.less',
})
export class SystemTaskComponent implements OnInit {
  @Input() title: string = '';
  /** 子页面自己画了标题栏的，由路由的 data.headable = false 关掉这一条 */
  head = true;

  private destroyRef = inject(DestroyRef);

  constructor(private router: Router, private local: LocalStorage) {}

  ngOnInit(): void {
    this.regist();
    this.refresh();
  }

  /**
   * 标题和是否显示标题栏都取自路由的 data，加页面时只在路由表写一行。
   * 唯一例外是「录像文件」：它是某个具体任务的子页，标题用任务名更直接，
   * 取不到再回落到路由里的「录像文件」
   */
  private refresh() {
    let root = this.router.routerState.snapshot.root;
    let title = RouteTool.title(root);
    if (this.match(root, 'file')) {
      title = this.local.system.task.info.get()?.Name || title;
    }
    this.title = title;
    this.head = RouteTool.headable(root);
  }

  /** 当前路由链上有没有这一段 path */
  private match(root: ActivatedRouteSnapshot, path: string): boolean {
    for (
      let node: ActivatedRouteSnapshot | null = root;
      node;
      node = node.firstChild
    ) {
      if (node.routeConfig?.path === path) {
        return true;
      }
    }
    return false;
  }

  private regist() {
    (
      this.router.events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      ) as Observable<NavigationEnd>
    ).subscribe(() => {
      this.refresh();
    });
  }
}
