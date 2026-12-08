export interface VideoConfig {
  upload: VideoUpladConfig;
  videoUrl: string;
  playback: PlaybackConfig;
  preview: PreviewConfig;
  /** https 下本地（127.0.0.1:9000）时要替换成的视频服务器 */
  server?: VideoServerConfigs;
}
interface VideoUpladConfig {
  suffix: string[];
}
interface PlaybackConfig {
  begin: number;
  end: number;
  stream: number;
}
interface PreviewConfig {
  stream: number;
}
export interface VideoServerConfigs {
  https?: VideoServerConfig;
}
export interface VideoServerConfig {
  host: string;
  port: number;
}
