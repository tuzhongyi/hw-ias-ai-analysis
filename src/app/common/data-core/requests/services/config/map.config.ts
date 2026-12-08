/** assets/config/map.json：高德地图的静态配置 */
export interface MapConfig {
  /** 安全密钥（_AMapSecurityConfig.securityJsCode） */
  code: string;
  /** Web 端 / JS 端 key */
  key: {
    web: string;
    js: string;
  };
  /** 自定义地图样式 key */
  style: {
    normal: string;
    road: string;
  };
  /** 需要一起加载的插件 */
  plugins: string[];
}
