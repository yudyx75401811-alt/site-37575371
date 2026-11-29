// 检查准备清单生成器 — 规则表内置在页面代码里，全部计算在浏览器完成。
// 科普参考，不构成诊疗建议；具体清肠方案以开单医生与内镜中心要求为准。

export const PTYPE_OPTIONS = ["胃镜", "肠镜", "胃肠镜"] as const;
export const PANES_OPTIONS = ["普通", "无痛"] as const;

export type PrepInput = { pdate: string; ptype: string; panes: string };

const DAY_MS = 86_400_000;
const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"] as const;

export function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

export function dateOnly(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export type PrepDay = {
  key: string;
  dLabel: string;
  fullDate: string;
  dateLabel: string;
  weekday: string;
  phase: string;
  food: string;
  water: string;
  prep: string;
};

export type PrepPlan = {
  ok: true;
  daysLeft: number;
  headline: string;
  typeLine: string;
  anesthesia: string | null;
  pastWarning: boolean;
  days: PrepDay[];
};

export type PrepFailure = { ok: false; message: string };

export function dayContent(off: number, colon: boolean): { food: string; water: string; prep: string } {
  if (off >= 4) {
    return {
      food: "正常饮食，逐步少油少辣；不吃带籽水果（猕猴桃、火龙果、草莓、番茄等）",
      water: "每日饮水 1500–2000ml",
      prep: colon
        ? "无需服清肠剂；平时便秘的人可提前与医生沟通清肠方案"
        : "无需特殊准备",
    };
  }
  if (off >= 2) {
    return {
      food:
        off === 2
          ? "少渣饮食：白粥、面条、蒸蛋、去皮鸡肉等低纤维食物；晚餐 18:00 前结束"
          : "少渣饮食：白粥、面条、蒸蛋、去皮鸡肉等低纤维食物，停蔬菜、水果、粗粮和坚果",
      water: "每日饮水 1500–2000ml",
      prep: colon ? "不要长时间憋便，顺手记录排便次数" : "无需特殊准备",
    };
  }
  if (off === 1) {
    return colon
      ? {
          food: "三餐流质：米汤、藕粉、过滤果汁、清汤；20:00 后禁食",
          water: "白天足量饮水；20:00 后只按清肠剂说明书补水",
          prep: "按说明书冲服清肠剂（如聚乙二醇电解质散），分次喝完，直到排出清水样便",
        }
      : {
          food: "三餐清淡流质；20:00 后禁食（流质也停）",
          water: "20:00 后不再饮水",
          prep: "晚餐尽量提前吃；早点休息，保证检查当天空腹",
        };
  }
  return colon
    ? {
        food: "禁食：不吃任何食物（含糖果、口香糖）",
        water: "检查前 2 小时起禁水；之前按最后一剂清肠剂说明书补水",
        prep: "检查前 4–6 小时服完最后一剂清肠剂（按说明书），排出清水样便后出发",
      }
    : {
        food: "禁食：不吃任何食物（含糖果、口香糖）",
        water: "全程禁水，到医院后再遵医嘱",
        prep: "保持空腹直接到院；检查结束前不要自行进食进水",
      };
}

function typeLineFor(ptype: string): string {
  if (ptype === "胃镜") return "胃镜检查（上消化道）：重点在空腹";
  if (ptype === "胃肠镜") return "胃肠镜（胃镜与肠镜同日进行）";
  return "肠镜检查（结直肠）：重点在肠道准备";
}

export function buildPrepPlan(input: PrepInput, today: Date = new Date()): PrepPlan | PrepFailure {
  const rawDate = (input.pdate ?? "").trim();
  if (rawDate === "") return { ok: false, message: "请先选择检查日期" };
  const exam = parseLocalDate(rawDate);
  if (!exam) return { ok: false, message: "日期格式不对：请按 2027-06-10 这样的格式填写检查日期" };
  const ptype = (PTYPE_OPTIONS as readonly string[]).includes(input.ptype) ? input.ptype : "肠镜";
  const panes = (PANES_OPTIONS as readonly string[]).includes(input.panes) ? input.panes : "普通";
  const colon = ptype !== "胃镜";

  const daysLeftRaw = Math.round((exam.getTime() - dateOnly(today).getTime()) / DAY_MS);
  const days: PrepDay[] = [];
  for (let off = 7; off >= 0; off--) {
    const d = new Date(exam.getFullYear(), exam.getMonth(), exam.getDate() - off);
    const c = dayContent(off, colon);
    days.push({
      key: `d${off}`,
      dLabel: `D-${off}`,
      fullDate: toISODate(d),
      dateLabel: `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
      weekday: `星期${WEEKDAYS[d.getDay()]}`,
      phase: off >= 4 ? "正常饮食期" : off >= 2 ? "少渣期" : off === 1 ? "清肠日" : "检查日",
      food: c.food,
      water: c.water,
      prep: c.prep,
    });
  }

  return {
    ok: true,
    daysLeft: Math.max(0, daysLeftRaw),
    headline: `距离检查还有 ${Math.max(0, daysLeftRaw)} 天${daysLeftRaw === 0 ? "——就是今天" : ""}`,
    typeLine: typeLineFor(ptype),
    anesthesia:
      panes === "无痛"
        ? "无痛（麻醉）检查：需提前完成麻醉评估——告知心肺病史、过敏史与当前用药；检查当天须家属陪同；检查后 24 小时内不得驾车、登高或签署重要文件。"
        : null,
    pastWarning: daysLeftRaw < 0 ? true : false,
    days,
  };
}
