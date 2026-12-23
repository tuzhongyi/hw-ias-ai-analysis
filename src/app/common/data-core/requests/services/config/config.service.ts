import { Injectable } from '@angular/core';
import { PathTool } from '../../../../tools/path-tool/path.tool';
import { MapConfig } from './map.config';
import { VideoConfig } from './video.config';

@Injectable({
  providedIn: 'root',
})
export class ConfigRequestService {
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
}
