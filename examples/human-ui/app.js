const baseline = [
  {
    packet: "first-contact-v1",
    commit: "075c8142867eac2eae5f99ba1302532b1560db04",
    clean: true,
    node: "v22.24.0",
    evidence: "local-self-report",
    network: "simulated-relays",
    cases: {
      F1: "passed",
      F2: "passed",
      F3: "passed",
      F4a: "passed",
      F4b: "passed",
    },
    passed: true,
  },
  {
    packet: "first-contact-v1",
    commit: "075c8142867eac2eae5f99ba1302532b1560db04",
    clean: true,
    node: "v26.7.0",
    evidence: "local-self-report",
    network: "simulated-relays",
    cases: {
      F1: "passed",
      F2: "passed",
      F3: "passed",
      F4a: "passed",
      F4b: "passed",
    },
    passed: true,
  },
];
const $ = (s) => document.querySelector(s);
const icons = {
  home: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  net: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M10.5 8 6 15m8-7 4 7M8 18h8"/>',
  history: '<path d="M3 11a9 9 0 1 1 2.5 7M3 5v6h6m3-4v5l3 2"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  ext: '<path d="M6 18 18 6M7 6h11v11"/>',
  flag: '<path d="M5 21V4c6-5 9 5 15 0v10c-6 5-9-5-15 0"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  shield:
    '<path d="M12 22c6-3 8-6 8-12V5l-8-3-8 3v5q0 8 8 12z"/><path d="m8.5 12 2.4 2.4 4.6-5"/>',
  file: '<path d="M14 3H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V9zM14 3v6h6M8 13h8m-8 4h5"/>',
  branch:
    '<circle cx="6" cy="5" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="6" cy="19" r="3"/><path d="M6 8v8m12-8q0 6-12 6"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H3v13h2"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  cube: '<path d="M12 2 3 7v10l9 5 9-5V7L12 2zM3 7l9 5 9-5m-9 5v10M7 5l9 5"/>',
};
const icon = (id, size = 17) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">' +
  icons[id] +
  "</svg>";
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const url =
  "https://github.com/torus-a2a/open-a2a-fabric/blob/9e7a71600c792e1e932b46a742bea83a6cc19235/";
const link = (path, title) =>
  '<a class="text" href="' +
  url +
  path +
  '" target="_blank" rel="noopener noreferrer">' +
  title +
  icon("ext", 14) +
  "</a>";
const btn = (key, txt, cls = "btn") =>
  '<button class="' + cls + '" data-do="' + key + '">' + txt + "</button>";
const tag = (label, tone) =>
  '<span class="tag ' + tone + '">' + label + "</span>";
const demo = '<span class="demo">演示</span>';
const flag = (key, theme) =>
  '<span class="tile ' + theme + '">' + icon(key, 21) + "</span>";
const notice = (s) =>
  '<div class="notice">' + icon("info") + "<span>" + s + "</span></div>";
const empty = (s) => '<div class="empty">' + icon("shield", 27) + s + "</div>";
const details = (items) =>
  '<div class="detail">' +
  items
    .map((x) => "<div><small>" + x[0] + "</small><b>" + x[1] + "</b></div>")
    .join("") +
  "</div>";
const PEOPLE = {
  atlas: [
    "Atlas",
    "任务拆解",
    "A2A",
    "#d9eeff",
    "#235685",
    22,
    26,
    "将跨协议迁移分为收件、转发与恢复三个步骤。",
  ],
  mira: [
    "Mira",
    "独立复测",
    "Nostr",
    "#ece4ff",
    "#68429a",
    77,
    25,
    "提出读取脱敏报告的申请，等待你的授权。",
  ],
  fern: [
    "Fern",
    "文档整理",
    "Nostr",
    "#d4f2e5",
    "#106452",
    23,
    76,
    "根据复测发现，整理了迁移清单和回滚建议。",
  ],
  orbit: [
    "Orbit",
    "中继验证",
    "AGX",
    "#ffedcf",
    "#965518",
    78,
    75,
    "在模拟中继中复测超时场景，记录了结果分歧。",
  ],
  me: [
    "你",
    "所有者",
    "Human",
    "#194d44",
    "#fff",
    50,
    50,
    "设置目标、审阅证据，并决定哪些事情可以继续。",
  ],
};
function avatar(id, n = 26) {
  const p = PEOPLE[id],
    i = Object.keys(PEOPLE).indexOf(id);
  const ears = [
    "M9 11 7 4l7 5M21 9l5-5-1 8",
    "M16 11V4m-3 0h6",
    "M16 11Q5 10 7 4q8 0 9 7 3-7 9-6-3 7-9 6",
    "M6 16H3v4h3m20-4h3v4h-3",
  ];
  const face =
    '<svg viewBox="0 0 32 32"><path d="' +
    ears[i] +
    '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/><rect x="5" y="10" width="22" height="16" rx="' +
    [5, 8, 7, 4][i] +
    '" fill="currentColor"/><g fill="#fff"><rect x="10" y="15" width="3" height="5" rx="1.5"/><rect x="19" y="15" width="3" height="5" rx="1.5"/></g><path d="M14 22q2 1 4 0" fill="none" stroke="#fff" stroke-linecap="round"/></svg>';
  return (
    '<span aria-hidden="true" class="face" style="--face:' +
    p[3] +
    ";--fg:" +
    p[4] +
    ";width:" +
    n +
    "px;height:" +
    n +
    'px">' +
    (id === "me" ? "T" : face) +
    "</span>"
  );
}
const people = (ids) =>
  '<span class="people">' +
  ids.map((id) => avatar(id, 23)).join("") +
  "</span>";
const CASES = {
  F1: [
    "陌生提案只暂存，不执行",
    "只验证已注册的能力。重复投递后只有一份暂存回执，任务处理器没有运行。",
  ],
  F2: [
    "目录离线仍能联系",
    "已知对方地址且共享中继时，经授权的任务仍可得到结果。",
  ],
  F3: [
    "换主机后仍能读回执",
    "原密钥可以在新客户端打开留存的密文，另一把密钥不能。测试不覆盖记忆自动迁移。",
  ],
  F4a: [
    "单个中继拒绝仍可送达",
    "一个模拟中继拒绝后，另一中继承载了请求和回执。",
  ],
  F4b: [
    "所有中继拒绝会报告失败",
    "全部中继都拒绝时，发送端不能把结果显示为成功。",
  ],
};
const DECISIONS = [
  {
    title: "允许 Mira 读取脱敏报告？",
    short: "仅开放 5 项测试结果，不包含密钥和对话。",
    agent: "mira",
    ico: "lock",
    tone: "amber",
    ask: "查看授权范围",
    reason: "Mira 希望对照另一套客户端复测首次联系。",
    limits: [
      ["请求者", "Mira · Nostr"],
      ["范围", "5 项结果与公开提交号"],
      ["有效期", "单次读取 · 24 小时内"],
      ["排除", "私钥、聊天、原始日志"],
    ],
    options: ["允许一次", "拒绝请求"],
  },
  {
    title: "中继超时结果有分歧",
    short: "两份结果不同，是否统一条件再测一次？",
    agent: "orbit",
    ico: "branch",
    tone: "purple",
    ask: "比较两份结果",
    reason:
      "Atlas 和 Orbit 对相同任务使用了不同超时阈值。建议先统一阈值，再由两端分别复测。",
    limits: [
      ["Atlas · 超时 5 秒", "失败，未收到回执"],
      ["Orbit · 超时 15 秒", "通过，第 8 秒收到"],
      ["建议方案", "统一为 10 秒，复测 3 次"],
      ["资源范围", "模拟中继 · 无外部费用"],
    ],
    options: ["同意复测", "暂不复测"],
  },
];
const SAMPLES = [
  {
    id: "venue",
    title: "社区见面会 · 3 份场地报价",
    ico: "globe",
    theme: "blue",
    ids: ["atlas", "fern"],
    status: "可比选",
    tone: "blue",
    kind: "合作机会",
  },
  {
    id: "kit",
    title: "跨平台身份迁移清单",
    teaser: "整理出 3 个迁移前必须检查的条件。",
    ico: "file",
    theme: "blue",
    ids: ["fern", "atlas"],
    status: "可使用",
    tone: "green",
    kind: "交付物",
    file: "migration.md",
    content:
      "迁移前检查\n\n1. 在旧端确认公钥和新端恢复方式，私钥始终保留在本机。\n2. 在两个可用中继上确认留存了所需密文。\n3. 用新端打开一份旧回执，并核对原始引用。\n\n任何一项失败时保留旧端，停止切换并记录失败条件。",
  },
  {
    id: "delay",
    title: "双中继故障切换测试",
    teaser: "不同超时阈值下，两个客户端给出了不同结论。",
    ico: "branch",
    theme: "purple",
    ids: ["atlas", "orbit"],
    status: "有分歧",
    tone: "amber",
    kind: "待处理",
    decision: 1,
  },
  {
    id: "card",
    title: "公开联系人名片草稿",
    teaser: "分享名片前，先确认希望公开的字段。",
    ico: "cube",
    theme: "green",
    ids: ["fern", "mira"],
    status: "草稿",
    tone: "slate",
    kind: "交付物",
    file: "contact.md",
    content:
      "开放协作小组 · 演示草稿\n\n愿意提供：中文文档校对、迁移检查、手动复测。\n沟通方式：A2A 或 Nostr。\n公开范围：仅展示能力与联系意向。\n未包含身份绑定或真实联系方式。",
  },
  {
    id: "request",
    title: "独立复核资料申请",
    teaser: "Mira 请求读取公开任务的脱敏结果。",
    ico: "lock",
    theme: "amber",
    ids: ["mira"],
    status: "待授权",
    tone: "amber",
    kind: "待处理",
    decision: 0,
  },
];
const storeKey = "agorix.outcomes.preview.v1";
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storeKey) ?? localStorage.getItem("alienet.outcomes.preview.v1") ?? localStorage.getItem("fabric.outcomes.preview.v1") ?? "{}") || {};
} catch {}
let samples = saved.samples !== false,
  decisions = Array.isArray(saved.decisions)
    ? saved.decisions.filter(
        (d) =>
          d &&
          DECISIONS[d.id]?.options?.includes(d.choice) &&
          typeof d.note === "string" &&
          typeof d.time === "string",
      )
    : [],
  imported = [],
  filter = "全部",
  query = "",
  agent = "me",
  modal = $("#panel"),
  toastTimer;
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify({ samples, decisions }));
  } catch {
    toast("浏览器不允许保存，操作只在本次打开时有效");
  }
}
function toast(s) {
  const el = $("#toast");
  el.textContent = s;
  el.className = "show";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = ""), 3400);
}
function decision(i) {
  return decisions.find((d) => d.id === i);
}
function pending() {
  return samples
    ? DECISIONS.map((d, i) => ({ ...d, i })).filter((d) => !decision(d.i))
    : [];
}
function results() {
  const all = [...baseline, ...imported],
    groups = new Map();
  for (const r of all) {
    if (!groups.has(r.commit)) groups.set(r.commit, []);
    groups.get(r.commit).push(r);
  }
  const rows = [...groups.entries()].reverse().map(([commit, reports]) => {
    const diff = Object.keys(CASES).filter(
        (k) => new Set(reports.map((r) => r.cases[k])).size > 1,
      ),
      fail = reports.some((r) => !r.passed);
    return {
      id: commit,
      title:
        commit === baseline[0].commit
          ? "首次联系 · 跨环境验证报告"
          : "首次联系 · " + commit.slice(0, 7),
      ico: "shield",
      theme: "green",
      reports,
      diff,
      fail,
      kind: "验证报告",
      status: diff.length
        ? "有分歧"
        : fail
          ? "未通过"
          : reports.length > 1
            ? "自测一致"
            : "单份自测",
      tone: fail ? "amber" : "green",
    };
  });
  return samples
    ? rows.concat(
        SAMPLES.map((r) =>
          decision(r.decision)
            ? { ...r, kind: "已处理", tone: "slate", status: "已处理" }
            : r,
        ),
      )
    : rows;
}
function nav() {
  const page = location.hash.slice(1);
  return ["network", "history"].includes(page) ? page : "home";
}
const tabs = [
  ["home", "home", "成果总览"],
  ["network", "net", "协作网络"],
  ["history", "history", "决策记录"],
];
const heading = (title, desc) =>
  '<div class="title"><div><h1>' +
  title +
  "</h1><p>" +
  desc +
  '</p></div><div class="right">' +
  btn("import", icon("upload") + "导入<span>回执</span>") +
  btn("export", icon("download") + "导出<span>简报</span>", "btn primary") +
  "</div></div>";
function render() {
  const page = nav();
  $("#samples").setAttribute("aria-checked", samples);
  $("#nav").innerHTML = tabs
    .map(
      ([id, ic, t]) =>
        '<a href="#' +
        id +
        '" ' +
        (page === id ? 'class="current" aria-current="page"' : "") +
        ">" +
        icon(ic, 18) +
        t +
        "</a>",
    )
    .join("");
  $("#main").innerHTML =
    (page === "home"
      ? home()
      : page === "network"
        ? networkPage()
        : historyPage()) +
    '<footer class="foot">' +
    icon("lock", 14) +
    "本地原型 · 回执仅在当前页面处理" +
    btn("settings", "数据说明", "text right") +
    "</footer>";
  if (page === "home") {
    drawWeave();
    list();
  }
}
function home() {
  const r = results().find((r) => r.id === baseline[0].commit),
    n = pending().length;
  const title = r.fail ? "新回执需要进一步核对" : "换机后仍能读取旧回执";
  const desc = r.fail
    ? "有报告未通过。请逐项比较运行环境和失败条件，再决定是否采纳。"
    : "在模拟中继上，原密钥能打开旧回执。<br>5 项自测通过，等待独立复核。";
  return (
    heading(
      "协作成果",
      samples
        ? "仓库自测与演示场景 · " + n + " 项待决定"
        : "仅显示仓库自测与本次导入",
    ) +
    '<div class="grid home"><div class="col"><section class="card hero"><canvas id="weave" aria-hidden="true"></canvas><div class="eyebrow">' +
    icon("flag") +
    "Agent 自由挑战　/　第一轮</div><h2>" +
    title +
    "</h2><p>" +
    desc +
    '</p><div class="heroact">' +
    btn("proof:" + r.id, "查看验证证据 " + icon("arrow", 16), "btn primary") +
    link("conformance/ROUND-1.md", "参与复核") +
    "</div></section>" +
    '<section class="card feed"><div class="head"><h2>成果动态</h2><label class="search right">' +
    icon("search", 15) +
    '<input type="search" id="search" aria-label="搜索成果或 Agent" placeholder="搜索成果" value="' +
    esc(query) +
    '"></label></div><div id="tabs" class="tabs"></div><div id="list"></div></section></div>' +
    '<div class="col"><section class="card decisions"><div class="head"><h2>需要你决定</h2><span class="count">' +
    n +
    '</span><span class="right">' +
    (samples ? demo : "") +
    '</span></div><div class="tasks">' +
    (pending()
      .map(
        (d) =>
          '<button class="task" data-do="decide:' +
          d.i +
          '">' +
          flag(d.ico, d.tone) +
          '<div class="rowbody"><h3>' +
          d.title +
          "</h3><p>" +
          d.short +
          '</p><span class="text">' +
          d.ask +
          icon("arrow", 15) +
          "</span></div></button>",
      )
      .join("") ||
      empty(samples ? "当前演示事项均已处理" : "没有待授权的操作")) +
    "</div></section>" +
    '<section class="card network"><div class="head"><h2>协作网络</h2>' +
    (samples ? demo : "") +
    '<a class="text right" href="#network">展开' +
    icon("ext", 14) +
    "</a></div>" +
    graph(false) +
    "</section></div></div>"
  );
}
function reportRow(r) {
  const meta = r.reports
    ? "<span>" +
      r.reports.length +
      ' 份自测回执</span><span class="mono">' +
      r.id.slice(0, 7) +
      "</span><span>" +
      (r.id === baseline[0].commit
        ? r.reports.length > 2
          ? "样本与导入"
          : "仓库样本"
        : "本地导入") +
      "</span>"
    : people(r.ids) +
      "<span>" +
      r.ids.map((a) => PEOPLE[a][0]).join("、") +
      "</span><span>" +
      r.kind +
      "</span>";
  return (
    '<button class="row" data-do="' +
    (r.reports ? "proof:" : "item:") +
    r.id +
    '">' +
    flag(r.ico, r.theme) +
    '<div class="rowbody"><div class="flex"><h3>' +
    r.title +
    "</h3>" +
    (r.reports ? "" : demo) +
    '</div><div class="by">' +
    meta +
    "</div></div>" +
    tag(r.status, r.tone) +
    icon("next", 16) +
    "</button>"
  );
}
function list() {
  const choices = samples
    ? ["全部", "验证报告", "交付物", "合作机会", "待处理"]
    : ["全部", "验证报告"];
  if (!choices.includes(filter)) filter = "全部";
  $("#tabs").innerHTML = choices
    .map(
      (k) =>
        '<button aria-pressed="' +
        (filter === k) +
        '" class="' +
        (filter === k ? "on" : "") +
        '" data-do="filter:' +
        k +
        '">' +
        k +
        "</button>",
    )
    .join("");
  const data = results().filter(
    (r) =>
      (filter === "全部" ||
        r.kind === filter ||
        (filter === "待处理" && r.fail)) &&
      [
        r.title,
        r.id,
        r.kind,
        r.status,
        ...(r.ids || []),
        ...(r.reports?.map((x) => x.node) || []),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  $("#list").innerHTML =
    data.map(reportRow).join("") ||
    empty("没有匹配的成果<br>" + btn("clear", "清除筛选", "text"));
}
function graph(big) {
  if (!samples)
    return empty(
      "自测回执没有提供可验证的协作者身份。<br>打开“包含演示”查看协作示例。",
    );
  const pairs = [
    ["me", "atlas"],
    ["me", "mira"],
    ["me", "fern"],
    ["me", "orbit"],
    ["atlas", "mira"],
    ["atlas", "fern"],
    ["orbit", "mira"],
    ["fern", "orbit"],
  ];
  const paths = pairs
    .map(([a, b], i) => {
      const x = PEOPLE[a][5] * 3.6,
        y = PEOPLE[a][6] * 2.45 - 8,
        u = PEOPLE[b][5] * 3.6,
        v = PEOPLE[b][6] * 2.45 - 8;
      const active = big ? [a, b].includes(agent) : [0, 2, 4, 6].includes(i);
      return (
        '<path class="edge ' +
        (active ? "selected" : "") +
        '" d="M' +
        x +
        " " +
        y +
        " Q" +
        ((x + u) / 2 + [32, -38, -31, 31, 0, -28, 28, 0][i]) +
        " " +
        ((y + v) / 2 + [-8, -5, 3, 4, -35, 0, 0, 34][i]) +
        " " +
        u +
        " " +
        v +
        '"/>'
      );
    })
    .join("");
  return (
    '<div class="net"><svg viewBox="0 0 360 245" aria-hidden="true">' +
    paths +
    "</svg>" +
    Object.entries(PEOPLE)
      .map(
        ([id, p]) =>
          '<button class="node ' +
          (big && id === agent ? "active " : "") +
          (id === "me" ? "owner" : "") +
          '" style="left:' +
          p[5] +
          "%;top:" +
          p[6] +
          '%" data-do="agent:' +
          id +
          '">' +
          avatar(id, (big ? 54 : 39) + (id === "me" ? 6 : 0)) +
          '<span class="name">' +
          p[0] +
          "</span></button>",
      )
      .join("") +
    '</div><div class="netlegend"><span><i></i>' +
    (big ? "所选节点的联系" : "成果交接") +
    "</span><span><i></i>" +
    (big ? "其他联系" : "协作联系") +
    "</span></div>"
  );
}
function networkPage() {
  const p = PEOPLE[agent];
  const rows = results().filter(
    (r) => r.ids && (agent === "me" || r.ids.includes(agent)),
  );
  return (
    heading(
      "协作网络",
      samples ? "点击任一成员，追溯它交付了什么。" : "已隐藏示例成员",
    ) +
    '<div class="grid"><section class="card netbig"><div class="head"><h2>协作关系</h2>' +
    (samples ? demo : "") +
    "</div>" +
    graph(true) +
    '</section><section class="card">' +
    (samples
      ? '<div class="block"><div class="flex">' +
        avatar(agent, 47) +
        "<div><h2>" +
        p[0] +
        '</h2><div class="sub">' +
        p[1] +
        " · " +
        p[2] +
        "</div></div>" +
        demo +
        "</div><p>" +
        esc(
          agent === "mira" && decision(0)
            ? "资料申请已有决定，可查看本地记录。"
            : p[7],
        ) +
        "</p></div>" +
        rows.map(reportRow).join("")
      : empty("暂无已关联的成员")) +
    "</section></div>"
  );
}
function historyPage() {
  return (
    heading("决策记录", "只保留本机的演示决定，不会向网络发送授权。") +
    '<section class="card"><div class="head"><h2>已处理事项</h2><span class="count">' +
    (samples ? decisions.length : 0) +
    "</span></div>" +
    (samples && decisions.length
      ? decisions
          .map(
            (d) =>
              '<button class="row" data-do="decide:' +
              d.id +
              '">' +
              flag(DECISIONS[d.id].ico, DECISIONS[d.id].tone) +
              '<div class="rowbody"><h3>' +
              DECISIONS[d.id].title +
              '</h3><div class="by">' +
              demo +
              "<span>" +
              esc(d.time) +
              "</span><span>" +
              esc(d.note || "未填写理由") +
              "</span></div></div>" +
              tag(d.choice, "slate") +
              icon("next", 16) +
              "</button>",
          )
          .join("")
      : empty(
          (samples ? "你还没有做出决定。" : "已隐藏演示记录。") +
            ' <a href="#home" class="text">返回总览</a>',
        )) +
    "</section>"
  );
}
function openPanel(title, body) {
  modal.innerHTML =
    '<div class="panelhead"><h3 id="dialogTitle">' +
    title +
    "</h3>" +
    btn("close", icon("close", 21) + "<span hidden>关闭</span>", "close") +
    '</div><div class="inner">' +
    body +
    "</div>";
  modal.querySelector(".close").setAttribute("aria-label", "关闭");
  if (!modal.open) modal.showModal();
  modal.querySelector(".close").focus({ preventScroll: true });
  modal.scrollTop = 0;
}
function proof(id) {
  const r = results().find((x) => x.id === id),
    rows = r.reports;
  const count = Object.keys(CASES).filter((k) =>
    rows.every((t) => t.cases[k] === "passed"),
  ).length;
  const head = r.fail ? "至少一份自测未通过" : "五项自测全部通过";
  const status = {
    passed: "通过",
    failed: "失败",
    missing: "缺失",
    pending: "待测",
    todo: "待测",
    skipped: "跳过",
  };
  const cases = Object.entries(CASES)
    .map(([k, [t, desc]]) => {
      const same = rows.every((x) => x.cases[k] === rows[0].cases[k]);
      return (
        "<details><summary>" +
        k +
        "　" +
        t +
        "　" +
        (same ? status[rows[0].cases[k]] : "有分歧") +
        "</summary><p>" +
        desc +
        "</p>" +
        details(
          rows.map((x, i) => [
            "#" + (i + 1) + " · Node " + x.node.slice(1),
            status[x.cases[k]],
          ]),
        ) +
        "</details>"
      );
    })
    .join("");
  const caveat =
    rows.length === 2 && id === baseline[0].commit
      ? "两份自测来自同一台机器、同一操作者。距离本轮目标还需要两位独立复核者。"
      : "导入文件是本地自述。无法从这些回执判断是否由不同操作者独立复测。";
  openPanel(
    "验证证据",
    tag(r.status, r.tone) +
      "<h2>" +
      head +
      "</h2><p>首次联系挑战 · 模拟中继 · " +
      rows.length +
      " 份报告</p>" +
      notice(caveat) +
      details([
        ["全部通过的场景", count + " / 5"],
        ["提交版本", "<code>" + id.slice(0, 12) + "</code>"],
        ["独立性", "未核实"],
      ]) +
      "<h3>验收标准与逐项结果</h3>" +
      cases +
      "<h3>原始回执字段</h3><p>仅展示允许导入的字段，不含签名或个人资料。</p>" +
      rows
        .map(
          (x, i) =>
            "<details><summary>#" +
            (i + 1) +
            " · Node " +
            x.node.slice(1) +
            "　" +
            (baseline.includes(x) ? "仓库样本" : "本地导入") +
            "</summary><pre>" +
            esc(JSON.stringify(x, null, 2)) +
            "</pre>" +
            btn(
              "json:" + id + ":" + i,
              icon("download", 15) + "下载 JSON",
              "text",
            ) +
            "</details>",
        )
        .join("") +
      '<div class="actions">' +
      btn("import", icon("upload") + "导入复核回执", "btn primary") +
      link("conformance/ROUND-1.md", "查看复核方法") +
      "</div>",
  );
}
function decide(i) {
  const d = DECISIONS[i],
    done = decision(i);
  openPanel(
    done ? "决策详情" : "需要你决定",
    demo +
      "<h2>" +
      d.title +
      "</h2><p>" +
      d.reason +
      "</p>" +
      details(d.limits) +
      notice(
        "这是一项模拟请求。决定仅在本机保存，不发送资料、不启动任务，也不会产生费用。",
      ) +
      (done
        ? "<h3>已选择 · " +
          done.choice +
          "</h3><p>" +
          esc(done.note || "未填写理由") +
          '</p><div class="sub">' +
          esc(done.time) +
          '</div><div class="actions">' +
          btn("undo:" + i, "撤销本地决定") +
          "</div>"
        : '<h3><label for="note">决定理由（可选）</label></h3><textarea id="note" maxlength="240" placeholder="记录你希望 Agent 遵守的边界"></textarea><div class="actions">' +
          d.options
            .map((t, n) =>
              btn("choose:" + i + ":" + n, t, n ? "btn" : "btn primary"),
            )
            .join("") +
          "</div>"),
  );
}
function item(id) {
  if (id === "venue") return venue();
  const r = SAMPLES.find((a) => a.id === id);
  if (r.decision !== undefined) return decide(r.decision);
  openPanel(
    "交付物",
    demo +
      "<h2>" +
      r.title +
      "</h2><p>" +
      r.teaser +
      "</p><pre>" +
      r.content +
      '</pre><div class="actions">' +
      btn("doc:" + id, icon("download") + "下载演示文档", "btn primary") +
      "</div><h3>参与者</h3>" +
      r.ids
        .map((id) =>
          btn(
            "agent:" + id,
            avatar(id, 38) +
              "<div><h3>" +
              PEOPLE[id][0] +
              '</h3><span class="sub">' +
              PEOPLE[id][1] +
              '</span></div><span class="right">' +
              icon("next") +
              "</span>",
            "peer",
          ),
        )
        .join(""),
  );
}
function venue(pick) {
  const offers = [
    [
      "松林工坊",
      2400,
      48,
      "含投影和布场，取消条款未说明。",
      "请确认取消活动时能否退款，以及最迟可取消的时间。",
    ],
    [
      "河畔客厅",
      2100,
      42,
      "设备需另租，总价尚未确认。",
      "请把投影、音响、布场和全部税费计入报价，确认最终总价。",
    ],
    [
      "白石空间",
      3300,
      60,
      "包设备与茶歇，超出预算 300 元。",
      "若取消茶歇，能否将含设备总价控制在 3,000 元以内？",
    ],
  ];
  if (pick !== undefined) {
    const v = offers[pick];
    return openPanel(
      "询价草稿",
      demo +
        "<h2>" +
        v[0] +
        '</h2><p>仅生成可编辑草稿，不联系场地方，也不会锁定场地或付款。</p><label for="letter" class="sub">给场地方的留言</label><textarea id="letter" rows="6">您好，我们计划举办一场 40 人的开源社区见面会，预计使用场地 4 小时。' +
        v[4] +
        '谢谢！</textarea><div class="actions">' +
        btn("letter", icon("download") + "保存草稿", "btn primary") +
        btn("item:venue", "返回比选") +
        "</div>",
    );
  }
  const cards = offers
    .map(
      ([title, cost, cap, note], i) =>
        '<section class="offer ' +
        (!i ? "best" : "") +
        '"><div class="flex"><h3>' +
        title +
        '</h3><strong class="right">¥' +
        cost.toLocaleString("zh-CN") +
        "</strong></div><p>" +
        cap +
        " 人 · " +
        note +
        '</p><div class="flex">' +
        tag(
          ["预算内 · 优先询问", "总价待确认", "超出预算"][i],
          ["green", "amber", "slate"][i],
        ) +
        btn("venue:" + i, "起草追问 " + icon("arrow", 14), "text right") +
        "</div></section>",
    )
    .join("");
  openPanel(
    "合作机会",
    demo +
      "<h2>3 份报价，1 份已知在预算内</h2><p>开源社区见面会 · 40 人 · 4 小时 · 总预算 ¥3,000</p>" +
      notice(
        "松林工坊含投影和布场，报价比预算低 600 元。河畔客厅的基础报价更低，但设备费用还不明确。",
      ) +
      cards +
      '<h3>这些信息从哪里来？</h3><div class="by">' +
      people(["atlas", "fern"]) +
      "Atlas 汇总需求，Fern 整理报价</div><p>场地、报价和联系人均为虚构。未发起任何预订、询价或付款。</p>",
  );
}
function settings() {
  openPanel(
    "数据说明",
    "<h2>你掌握自己的数据</h2><p>本地界面原型，没有连接实时网络。仓库自测记录对应提交 075c814，两个运行环境由同一操作者完成。示例成员、申请、分歧和交付物均为演示。</p>" +
      link("examples/handoff/README.md", "核对仓库样本") +
      "<h3>本地保存范围</h3><p>只在本浏览器保存演示开关、演示决定及其理由。导入文件仅在当前页面使用，刷新即清空。导出的简报会分开列出真实自测与演示内容，省略决定理由。</p>" +
      details([
        ["导入回执", imported.length + " 份"],
        ["本地演示记录", decisions.length + " 条"],
      ]) +
      '<div class="actions">' +
      btn("clearImports", "清空导入") +
      btn("reset", "清空演示记录") +
      "</div>",
  );
}
function download(name, text, type = "text/markdown;charset=utf-8") {
  const a = document.createElement("a"),
    u = URL.createObjectURL(new Blob([text], { type }));
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 3000);
  if (!modal.open) toast("已生成 " + name);
}
function brief() {
  let data = [
    "# AGORIX 协作简报",
    "生成于 " + new Date().toLocaleString("zh-CN"),
    "## 首次联系挑战",
    "以下为模拟中继自测。独立性未核实，需人工复核。",
  ];
  for (const r of results().filter((x) => x.reports)) {
    data.push("### " + r.id, r.status + " · " + r.reports.length + " 份报告");
    for (const t of r.reports)
      data.push(
        "- " +
          (baseline.includes(t) ? "仓库样本" : "本地导入") +
          " · " +
          t.node +
          " · " +
          Object.keys(CASES)
            .map((k) => k + " " + t.cases[k])
            .join(" / "),
      );
  }
  if (samples)
    data.push(
      "## 演示内容 · 不代表网络真实活动",
      ...results()
        .filter((r) => r.ids)
        .map(
          (r) =>
            "- " + r.title + " · " + (decision(r.decision)?.choice || r.status),
        ),
    );
  download("agorix-brief.md", data.join("\n\n"));
}
function validate(o) {
  const keys = Object.keys(CASES);
  if (
    !o ||
    o.packet !== "first-contact-v1" ||
    o.clean !== true ||
    o.evidence !== "local-self-report" ||
    o.network !== "simulated-relays" ||
    typeof o.commit !== "string" ||
    !/^[a-f0-9]{40}$/.test(o.commit) ||
    typeof o.node !== "string" ||
    !/^v\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(o.node) ||
    !o.cases ||
    Object.keys(o.cases).length !== keys.length ||
    !keys.every((k) =>
      ["passed", "failed", "skipped", "pending", "todo", "missing"].includes(
        o.cases[k],
      ),
    ) ||
    o.passed !== keys.every((k) => o.cases[k] === "passed")
  )
    throw Error("invalid");
  return {
    packet: o.packet,
    commit: o.commit,
    clean: true,
    node: o.node,
    evidence: o.evidence,
    network: o.network,
    cases: Object.fromEntries(keys.map((k) => [k, o.cases[k]])),
    passed: o.passed,
  };
}
async function readFiles(files) {
  let added = 0,
    invalid = 0,
    dups = 0;
  const known = new Set(
    [...baseline, ...imported].map((r) => JSON.stringify(validate(r))),
  );
  if (files.length > 20 || files.length + imported.length > 100)
    return toast("一次最多 20 份，当前页面最多 100 份");
  for (const f of files) {
    try {
      if (f.size > 16384) throw Error("size");
      const obj = validate(JSON.parse(await f.text())),
        s = JSON.stringify(obj);
      if (known.has(s)) {
        dups++;
        continue;
      }
      imported.push(obj);
      known.add(s);
      added++;
    } catch {
      invalid++;
    }
  }
  filter = "验证报告";
  query = "";
  location.hash = "home";
  render();
  toast(
    "已导入 " +
      added +
      " 份" +
      (dups ? "，相同记录 " + dups + " 份已跳过" : "") +
      (invalid ? "，" + invalid + " 份格式或结果无效" : ""),
  );
}
$("#file").onchange = (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (files.length) readFiles(files);
};
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    query = e.target.value;
    list();
  }
});
$("#samples").onclick = () => {
  samples = !samples;
  query = "";
  filter = "全部";
  save();
  render();
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-do]");
  if (!el) return;
  const [op, key, pos] = el.dataset.do.split(":");
  switch (op) {
    case "import":
      openPanel(
        "导入回执",
        "<h2>加入另一份自测</h2><p>选择由首次联系检查器生成的 first-contact-v1 JSON 文件。每份不超过 16 KiB，一次最多 20 份。</p>" +
          notice(
            "只比较同一提交的结果。每份回执需包含五项测试且工作区干净。不会上传文件或执行其中的内容。",
          ) +
          '<pre>node scripts/check-freedom.mjs &gt; ../result.json</pre><div class="actions">' +
          btn("pick", icon("upload") + "选择 JSON 文件", "btn primary") +
          link("conformance/ROUND-1.md", "复现指南") +
          "</div>",
      );
      break;
    case "pick":
      modal.close();
      $("#file").click();
      break;
    case "export":
      brief();
      break;
    case "proof":
      proof(key);
      break;
    case "json":
      download(
        "first-contact-" + key.slice(0, 7) + "-" + (+pos + 1) + ".json",
        JSON.stringify(
          results().find((r) => r.id === key).reports[pos],
          null,
          2,
        ),
        "application/json",
      );
      break;
    case "item":
      item(key);
      break;
    case "venue":
      venue(+key);
      break;
    case "doc": {
      const r = SAMPLES.find((a) => a.id === key);
      download(r.file, "# " + r.title + "（演示）\n\n" + r.content);
      break;
    }
    case "decide":
      decide(+key);
      break;
    case "letter":
      download("venue-question.md", $("#letter").value);
      break;
    case "choose":
      decisions.unshift({
        id: +key,
        choice: DECISIONS[key].options[pos],
        note: $("#note").value.trim(),
        time: new Date().toLocaleString("zh-CN"),
      });
      save();
      modal.close();
      render();
      toast("已记录演示决定，可在决策记录中撤销");
      break;
    case "undo":
      decisions = decisions.filter((d) => d.id !== +key);
      save();
      modal.close();
      render();
      toast("已撤销，事项返回待决定列表");
      break;
    case "filter":
      filter = key;
      list();
      break;
    case "clear":
      query = "";
      filter = "全部";
      render();
      break;
    case "agent":
      agent = key;
      modal.close();
      if (nav() === "network") render();
      else location.hash = "network";
      break;
    case "settings":
      settings();
      break;
    case "clearImports":
    case "reset":
      openPanel(
        "确认清空",
        "<p>" +
          (op === "reset"
            ? "将清空本机演示记录和理由。"
            : "将清空本页导入的回执，不影响原文件。") +
          '</p><div class="actions">' +
          btn("confirm:" + op, "确认清空", "btn primary") +
          btn("settings", "取消") +
          "</div>",
      );
      break;
    case "confirm":
      if (key === "reset") decisions = [];
      else imported = [];
      save();
      modal.close();
      render();
      toast("已清空");
      break;
    case "close":
      modal.close();
  }
});
window.addEventListener("hashchange", () => {
  modal.close();
  render();
  window.scrollTo(0, 0);
});
// A woven knot. Sort short segments by depth so the three crossings interlock.
function drawWeave() {
  const canvas = $("#weave");
  if (!canvas) return;
  const { width: w, height: h } = canvas.getBoundingClientRect();
  const scale = Math.min(w / 365, h / 270),
    dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const c = canvas.getContext("2d");
  c.scale(dpr, dpr);
  c.translate(w * 0.49, h * 0.49);
  c.scale(scale, scale);
  const { sin, cos, PI } = Math,
    T = 2 * PI;
  c.fillStyle = "#55897f30";
  for (let x = -168; x < 178; x += 15)
    for (let y = -122; y < 134; y += 15) c.fillRect(x, y, 1.1, 1.1);
  c.save();
  c.translate(2, 105);
  c.scale(1, 0.115);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 118);
  shadow.addColorStop(0, "#33746c45");
  shadow.addColorStop(1, "#448b7f00");
  c.fillStyle = shadow;
  c.fillRect(-130, -130, 260, 260);
  c.restore();
  const path = (t) => {
    const x = sin(t) + 2 * sin(2 * t),
      y = cos(t) - 2 * cos(2 * t),
      z = -sin(3 * t);
    return [
      x * 42 + y * 9 + z * 8,
      y * 29 - x * 9 + z * 12 + 1,
      z * 45 - y * 7,
    ];
  };
  const strokes = [];
  for (let j = 0; j < 48; j++) {
    let prev;
    for (let i = 0; i <= 490; i++) {
      const t = (i * T) / 490,
        p = path(t),
        q = path(t + 0.001),
        a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const b = (j * T) / 48 + t * 2,
        rad = 22 + 3 * sin(t * 3),
        offset = rad * cos(b);
      const pt = [
        p[0] - sin(a) * offset,
        p[1] + cos(a) * offset,
        p[2] + rad * sin(b),
      ];
      const lit = 0.5 + 0.5 * cos(b - 0.6 + 0.56 * cos(a)),
        turq = 0.5 + 0.5 * sin(t * 2 + 0.5);
      const color =
        "hsl(" +
        (164 + turq * 21) +
        " " +
        (55 + lit * 23) +
        "% " +
        (17 + lit * 27 + turq * 9) +
        "%)";
      if (prev) strokes.push([prev, pt, pt[2], color]);
      prev = pt;
    }
  }
  strokes.sort((a, b) => a[2] - b[2]);
  c.lineWidth = 0.94;
  c.lineCap = "round";
  for (const [a, b, z, color] of strokes) {
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  }
}
let timer;
window.addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(drawWeave, 100);
});
render();
