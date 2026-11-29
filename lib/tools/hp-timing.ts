// 呼气试验前停药间隔科普参考计算器 — 规则表内置，浏览器本地计算。
// 参考来源：MedlinePlus「H. pylori testing」；具体停药安排以开单医生意见为准。

export const HPLAN_OPTIONS = ["未安排", "尿素呼气试验", "粪便抗原检测", "胃镜活检"] as const;
export const HDRUG_OPTIONS = ["抗生素", "铋剂", "质子泵抑制剂", "H2受体拮抗剂", "都没有"] as const;

export type Hplan = (typeof HPLAN_OPTIONS)[number];
export type Hdrug = (typeof HDRUG_OPTIONS)[number];

type DrugRule = { weeks: 2 | 4; examples: string; reason: string };

const DRUG_TABLE: Record<Exclude<Hdrug, "都没有">, DrugRule> = {
  抗生素: {
    weeks: 4,
    examples: "阿莫西林、克拉霉素、甲硝唑、四环素",
    reason: "抗生素会直接抑制或杀灭幽门螺杆菌，停药时间不够，检测容易出假阴性。",
  },
  铋剂: {
    weeks: 4,
    examples: "枸橼酸铋钾、果胶铋",
    reason: "铋剂在胃内形成保护膜并影响细菌活性，同样需要约 4 周的清洗期。",
  },
  质子泵抑制剂: {
    weeks: 2,
    examples: "奥美拉唑、雷贝拉唑、艾司奥美拉唑",
    reason: "强效抑酸会减少胃内的幽门螺杆菌负荷，呼气试验和粪便抗原检测都可能出现假阴性。",
  },
  H2受体拮抗剂: {
    weeks: 2,
    examples: "法莫替丁",
    reason: "H2 受体拮抗剂也有抑酸作用，需要约 2 周的清洗期。",
  },
};

const PLAN_NOTES: Record<Hplan, string> = {
  未安排: "检测计划还未安排：先与开单医生确认检测方式与时间，再按上面的间隔倒推停药。",
  尿素呼气试验: "尿素呼气试验（碳 13 / 碳 14）对抑酸药和抗生素最敏感，按间隔停药最关键。",
  粪便抗原检测: "粪便抗原检测同样受抗生素和抑酸药影响，停药间隔与呼气试验一致。",
  胃镜活检: "胃镜活检在检查中取组织送检，仍建议按间隔停药，避免假阴性。",
};

export const HP_SOURCE = {
  name: "MedlinePlus：H. pylori testing",
  url: "https://medlineplus.gov/lab-tests/h-pylori-testing/",
  updated: "2026-11-28",
} as const;

export type HpOk = {
  ok: true;
  drug: Hdrug;
  interval: string;
  intervalNote: string;
  planNote: string;
  reasons: string[];
};

export type HpFailure = { ok: false; message: string };

export function buildHpTiming(hplan: string, hdrug: string): HpOk | HpFailure {
  if (!(HPLAN_OPTIONS as readonly string[]).includes(hplan)) {
    return { ok: false, message: "请先选择检测计划" };
  }
  if (!(HDRUG_OPTIONS as readonly string[]).includes(hdrug)) {
    return { ok: false, message: "请先选择正在服用的药物" };
  }
  const plan = hplan as Hplan;
  const drug = hdrug as Hdrug;

  if (drug === "都没有") {
    return {
      ok: true,
      drug,
      interval: "无需停药",
      intervalNote:
        "按你选的这类情况，无需停药。就诊时把你正在吃的所有药（含中成药和保健品）告诉开单医生，由医生确认是否需要调整。",
      planNote: PLAN_NOTES[plan],
      reasons: [],
    };
  }

  const rule = DRUG_TABLE[drug];
  return {
    ok: true,
    drug,
    interval: `约 ${rule.weeks} 周`,
    intervalNote: `检测前约 ${rule.weeks} 周停用${drug}（${rule.examples}），到检测日当天正好停够。`,
    planNote: PLAN_NOTES[plan],
    reasons: [rule.reason],
  };
}
