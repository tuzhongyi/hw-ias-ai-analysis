import { Injectable } from '@angular/core';
import { LocalStorage } from '../../../../storage/local.storage';
import { PathTool } from '../../../../tools/path-tool/path.tool';
import { MapConfig } from './map.config';
import { VideoConfig } from './video.config';

@Injectable({
  providedIn: 'root',
})
export class ConfigRequestService {
  constructor(private local: LocalStorage) {}

  get video() {
    return new Promise<VideoConfig>((resolve) => {
      fetch(`${PathTool.config.video}?t=${new Date().getTime()}`)
        .then((res) => res.json())
        .then((data: VideoConfig) => {
          resolve(data);
        });
    });
  }

  get map() {
    return new Promise<MapConfig>((resolve, reject) => {
      fetch(`${PathTool.config.map}?t=${new Date().getTime()}`)
        .then((res) => res.json())
        .then((data: MapConfig) => {
          resolve(data);
        })
        .catch((e) => {
          console.error('[map] 地图配置读取失败', e);
          reject(e);
        });
    });
  }

  get version() {
    return new Promise<string>((resolve) => {
      fetch(`${PathTool.config.version}?t=${new Date().getTime()}`)
        .then((res) => res.json())
        .then((data) => {
          resolve(data.version);
        });
    });
  }

  get location() {
    return new Promise<[number, number] | undefined>((resolve) => {
      fetch(`${PathTool.config.location}?t=${new Date().getTime()}`)
        .then((res) => res.json())
        .then((datas) => {
          let username = this.local.auth.get().username;
          let data = datas.find((x: any) => x.name === username);
          if (data) {
            resolve(data.center);
          } else {
            resolve(undefined);
          }
        });
    });
  }
}
