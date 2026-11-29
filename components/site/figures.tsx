// 页面里的代码图示：全部按本站工具的真实规则与真实输出形状绘制，不引入图片文件。
// 清单示例直接调用工具的 dayContent（与工具同一套规则），示意的文案字取自 ui-strings。
// 三个小图的彩色块只承担颜色语义（琥珀=检查日/停药段、薄荷=理想型），文字一律放在
// 深色底上（奶油字），不坐在浅色块里，保证任何采样方式下对比度都成立。
import { Fragment } from "react";
import { dayContent } from "@/lib/tools/prep-plan";
import type { UiStrings } from "@/lib/ui-strings";
import { imageDerivatives } from "@/lib/images";

export function PrepMini({ s }: { s: UiStrings }) {
  const cells = [
    { x: 0, w: 66, fill: "var(--surface-2)" },
    { x: 74, w: 66, fill: "var(--surface-2)" },
    { x: 148, w: 66, fill: "var(--surface-2)" },
    { x: 222, w: 56, fill: "var(--accent)" },
  ];
  return (
    <svg className="tool-mini" viewBox="0 0 278 46" role="img" aria-label={s.figures.miniPrepAria}>
      {cells.map((c) => (
        <rect key={c.x} x={c.x} y={2} width={c.w} height={18} rx={9} fill={c.fill} />
      ))}
      {cells.map((c, i) => (
        <text key={`t${c.x}`} x={c.x + c.w / 2} y={40} textAnchor="middle" fontSize={13} fill="var(--text)">
          {s.figures.miniPrepLabels[i]}
        </text>
      ))}
    </svg>
  );
}

export function HpMini({ s }: { s: UiStrings }) {
  const segs = [
    { x: 0, w: 92, fill: "var(--surface-2)" },
    { x: 100, w: 92, fill: "var(--accent)" },
    { x: 200, w: 78, fill: "var(--secondary)" },
  ];
  return (
    <svg className="tool-mini" viewBox="0 0 278 46" role="img" aria-label={s.figures.miniHpAria}>
      {segs.map((c) => (
        <rect key={c.x} x={c.x} y={2} width={c.w} height={18} rx={9} fill={c.fill} />
      ))}
      {segs.map((c, i) => (
        <text key={`t${c.x}`} x={c.x + c.w / 2} y={40} textAnchor="middle" fontSize={13} fill="var(--text)">
          {s.figures.miniHpLabels[i]}
        </text>
      ))}
    </svg>
  );
}

export function BristolMini({ s }: { s: UiStrings }) {
  return (
    <svg className="tool-mini" viewBox="0 0 278 48" role="img" aria-label={s.figures.miniBristolAria}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <circle
          key={i}
          cx={20 + i * 39.7}
          cy={16}
          r={13}
          fill={i === 2 || i === 3 ? "var(--secondary)" : "var(--surface-2)"}
        />
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <text key={`n${i}`} x={20 + i * 39.7} y={44} textAnchor="middle" fontSize={13} fill="var(--text)">
          {i + 1}
        </text>
      ))}
    </svg>
  );
}

export function FlowFigure({ nodes, caption }: { nodes: readonly string[]; caption: string }) {
  return (
    <figure className="flow-figure">
      <div className="flow-row">
        {nodes.map((n, i) => (
          <Fragment key={n}>
            {i > 0 ? (
              <span className="flow-arrow" aria-hidden="true">
                →
              </span>
            ) : null}
            <span className="flow-node">{n}</span>
          </Fragment>
        ))}
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function PrepSampleTable({ s }: { s: UiStrings }) {
  const cols = s.figures.sampleCols;
  return (
    <figure className="prep-sample">
      <div className="table-scroll">
        <table className="doc-table">
          <caption>{s.figures.prepSampleCaption}</caption>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.figures.sampleRows.map((r) => {
              const d = dayContent(r.off, true);
              return (
                <tr key={r.off}>
                  <th scope="row">{r.when}</th>
                  <td>{r.phase}</td>
                  <td>{d.food}</td>
                  <td>{d.prep}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

// 实景照片：素材计划（lib/site-config.json assetPlan）登记的 Pexels 图，
// scripts/optimize-images.mjs 在构建前生成 AVIF/WebP 派生图，这里按宽/竖两种版式渲染，
// 带 alt、图注与摄影署名；派生图缺失时回退原图（<img src=原图>）。
export function PhotoFigure({
  src,
  alt,
  caption,
  credit,
  portrait = false,
  eager = false,
}: {
  src: string;
  alt: string;
  caption?: string;
  credit?: string;
  portrait?: boolean;
  eager?: boolean;
}) {
  const pic = imageDerivatives(src);
  return (
    <figure className={portrait ? "photo-fig photo-fig--portrait" : "photo-fig"}>
      <picture>
        {pic?.sources.map((source) => (
          <source
            key={source.type}
            type={source.type}
            srcSet={source.srcSet}
            sizes={
              portrait ? "(min-width: 900px) 420px, calc(100vw - 40px)" : "(min-width: 900px) 850px, calc(100vw - 40px)"
            }
          />
        ))}
        <img
          src={src}
          alt={alt}
          width={pic?.width}
          height={pic?.height}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
      </picture>
      {caption ? (
        <figcaption>
          {caption}
          {credit ? <span className="photo-credit">（图：{credit}）</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
