import { PGMPixels } from './pgm.tool';

/** PGM 像素坐标：col 列、row 行，都从左上角数 */
export interface CostmapPixelPoint {
  col: number;
  row: number;
}

/**
 * 在 PGM 上找一条可通行路径（A*）。
 * 白（value > 245，Negate 时取反后判断）算可通行，其余（障碍 / 未知）不可走。
 *
 * 大图（几千万像素）直接搜太吃内存，按 stride 降采样后再搜，
 * 结果再换算回原图像素坐标
 */
export class CostmapPathTool {
  /** 某个像素是否可通行 */
  static free(
    pgm: PGMPixels,
    col: number,
    row: number,
    negate = 0,
  ): boolean {
    if (col < 0 || row < 0 || col >= pgm.width || row >= pgm.height) {
      return false;
    }
    let value = pgm.pixels[row * pgm.width + col];
    if (negate) {
      value = 255 - value;
    }
    return value > 245;
  }

  /**
   * 找路径；找不到返回 undefined。
   * 起点 / 终点不在空地上时会就近找一格空地
   */
  static find(
    pgm: PGMPixels,
    start: CostmapPixelPoint,
    end: CostmapPixelPoint,
    negate = 0,
    stride = 4,
  ): CostmapPixelPoint[] | undefined {
    let gw = Math.ceil(pgm.width / stride);
    let gh = Math.ceil(pgm.height / stride);

    /** 降采样格子是否可走：四角都必须是空地，避免把薄墙漏掉 */
    let is_free = (c: number, r: number): boolean => {
      if (c < 0 || r < 0 || c >= gw || r >= gh) {
        return false;
      }
      let c0 = c * stride;
      let r0 = r * stride;
      let c1 = Math.min(c0 + stride - 1, pgm.width - 1);
      let r1 = Math.min(r0 + stride - 1, pgm.height - 1);
      return (
        this.free(pgm, c0, r0, negate) &&
        this.free(pgm, c1, r0, negate) &&
        this.free(pgm, c0, r1, negate) &&
        this.free(pgm, c1, r1, negate)
      );
    };

    /** 找最近的空地格子 */
    let nearest = (c: number, r: number): { c: number; r: number } | undefined => {
      if (is_free(c, r)) {
        return { c, r };
      }
      let radius = Math.max(3, Math.ceil(10 / stride) * 4);
      for (let d = 1; d <= radius; d++) {
        for (let dc = -d; dc <= d; dc++) {
          for (let dr = -d; dr <= d; dr++) {
            if (Math.abs(dc) !== d && Math.abs(dr) !== d) {
              continue;
            }
            if (is_free(c + dc, r + dr)) {
              return { c: c + dc, r: r + dr };
            }
          }
        }
      }
      return undefined;
    };

    let s = nearest(
      Math.floor(start.col / stride),
      Math.floor(start.row / stride),
    );
    let e = nearest(Math.floor(end.col / stride), Math.floor(end.row / stride));
    if (!s || !e) {
      return undefined;
    }

    let count = gw * gh;
    let g = new Float32Array(count).fill(Infinity);
    let came = new Int32Array(count).fill(-1);
    let closed = new Uint8Array(count);
    let startIndex = s.r * gw + s.c;
    let endIndex = e.r * gw + e.c;

    // 八邻域：上下左右 + 对角
    let dc = [1, -1, 0, 0, 1, 1, -1, -1];
    let dr = [0, 0, 1, -1, 1, -1, 1, -1];
    let cost = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2];

    let heuristic = (c: number, r: number) => {
      let dx = Math.abs(c - e.c);
      let dy = Math.abs(r - e.r);
      return (
        dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy)
      );
    };

    // 简易二叉堆
    let heap: number[] = [];
    let f = new Float32Array(count).fill(Infinity);
    let push = (index: number, value: number) => {
      f[index] = value;
      heap.push(index);
      let i = heap.length - 1;
      while (i > 0) {
        let p = (i - 1) >> 1;
        if (f[heap[p]] <= f[heap[i]]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    let pop = (): number | undefined => {
      if (heap.length === 0) {
        return undefined;
      }
      let top = heap[0];
      let last = heap.pop()!;
      if (heap.length > 0) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          let l = i * 2 + 1;
          let r = l + 1;
          let m = i;
          if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l;
          if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };

    g[startIndex] = 0;
    push(startIndex, heuristic(s.c, s.r));

    let found = false;
    let expanded = 0;
    const limit = Math.min(count, 2_000_000);

    while (expanded < limit) {
      let index = pop();
      if (index === undefined) {
        break;
      }
      if (index === endIndex) {
        found = true;
        break;
      }
      if (closed[index]) {
        continue;
      }
      closed[index] = 1;
      expanded++;

      let c = index % gw;
      let r = (index - c) / gw;
      for (let k = 0; k < 8; k++) {
        let nc = c + dc[k];
        let nr = r + dr[k];
        if (!is_free(nc, nr)) {
          continue;
        }
        // 对角方向不能贴着墙角穿过去
        if (k >= 4 && (!is_free(nc, r) || !is_free(c, nr))) {
          continue;
        }
        let ni = nr * gw + nc;
        if (closed[ni]) {
          continue;
        }
        let ng = g[index] + cost[k];
        if (ng < g[ni]) {
          g[ni] = ng;
          came[ni] = index;
          push(ni, ng + heuristic(nc, nr));
        }
      }
    }

    if (!found) {
      return undefined;
    }

    let path: CostmapPixelPoint[] = [];
    for (let index = endIndex; index !== -1; index = came[index]) {
      let c = index % gw;
      let r = (index - c) / gw;
      path.push({
        col: Math.min(c * stride + Math.floor(stride / 2), pgm.width - 1),
        row: Math.min(r * stride + Math.floor(stride / 2), pgm.height - 1),
      });
      if (index === startIndex) {
        break;
      }
    }
    path.reverse();
    return path;
  }
}
