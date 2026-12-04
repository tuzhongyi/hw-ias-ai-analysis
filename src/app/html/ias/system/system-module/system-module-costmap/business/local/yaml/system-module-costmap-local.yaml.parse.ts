import { SystemModuleCostmapLocalYaml } from './system-module-costmap-local.yaml.model';

/**
 * map.yaml 的解析，结构见 system-module-costmap-local.yaml.model。
 * 极简实现：一行 key: value，值支持数字、字符串和单行数组
 * （参考文件里 origin 是 [-5.65, -13.05, 0.0]，arc 是跨行数组，这里不用）
 */
export class SystemModuleCostmapLocalYamlParse {
  static parse(text: string): SystemModuleCostmapLocalYaml {
    let values: Record<string, any> = {};
    for (let line of text.split(/\r?\n/)) {
      let value = line.trim();
      if (!value || value.startsWith('#')) {
        continue;
      }
      let index = value.indexOf(':');
      if (index < 0) {
        continue;
      }
      let key = value.slice(0, index).trim();
      let body = value.slice(index + 1).trim();
      if (!body) {
        continue;
      }
      if (body.startsWith('[') && body.endsWith(']')) {
        let inner = body.slice(1, -1).trim();
        values[key] = inner
          ? inner.split(',').map((x) => Number(x.trim()))
          : [];
      } else if (!isNaN(Number(body))) {
        values[key] = Number(body);
      } else {
        values[key] = body;
      }
    }
    return values as SystemModuleCostmapLocalYaml;
  }
}
