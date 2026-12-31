import type { Row, Snapshot, Feed } from "./outcome-types.js";
import { drawWeave } from "./weave.js";
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const panel = $<HTMLDialogElement>("#panel"),
	select = $<HTMLSelectElement>("#identity"),
	reload = $<HTMLButtonElement>("#reload");
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", ...children: (Node | string)[]) {
	const e = document.createElement(tag);
	e.className = cls;
	e.append(...children);
	return e;
}
function btn(cls: string, action: () => void, ...parts: (Node | string)[]) {
	const b = el("button", cls, ...parts);
	b.onclick = action;
	return b;
}
const short = (v: string) => (v.length > 19 ? v.slice(0, 10) + "…" + v.slice(-5) : v);
const date = (v: string) => new Date(v).toLocaleString("zh-CN", { hour12: false });
const heading = (title: string, ...extras: Node[]) => el("div", "head", el("h2", "", title), ...extras);
const note = (s: string) => el("p", "description", s);
const tag = (t: string, c = "green") => el("span", "tag " + c, t);
const states = {
	contact: "联系",
	completed: "结果已返回",
	opportunity: "收到请求",
	working: "进行中",
	processed: "执行方已处理",
	unknown: "结果未确认",
	failed: "失败",
};
const sources = {
	history: "本机消息记录",
	poll: "AGX 加密收件箱",
	nostr: "Nostr · 已验签的 kind 4 事件",
	journal: "本机任务记录",
	sync: "Agent 加密同步 · 已核对发送方",
	export: "远端脱敏导出 · 未独立验签",
};
let snapshot: Snapshot | undefined,
	filter = 0,
	query = "",
	limit = 12;
const current = () => snapshot!.feeds[select.selectedIndex];
const relation = (r: Row) => (r.direction === "in" ? "收到" : "发出");
function open(title: string, ...content: Node[]) {
	const close = btn("close", () => panel.close(), "✕");
	close.ariaLabel = "关闭";
	const h = el("h2", "", title);
	h.id = "dialogTitle";
	panel.replaceChildren(el("div", "panelhead", h, close), el("div", "inner", ...content));
	if (!panel.open) panel.showModal();
	panel.scrollTop = 0;
}
function details(r: Row) {
	const dl = el("dl");
	const add = (key: string, value?: string) => {
		if (value) dl.append(el("dt", "", key), el("dd", "", value));
	};
	add("来源", sources[r.source]);
	add("当前身份", current().owner);
	add("对方", r.peer);
	add("时间 · 本地时区", date(r.at));
	add("消息或任务请求方向", relation(r));
	add("能力", r.capability);
	add("任务 ID", r.taskId);
	add("结果摘要", r.summary);
	add("结果指纹 · SHA-256", r.digest);
	add(r.source === "sync" ? "脱敏记录 ID" : r.source === "journal" ? "本机记录 ID" : "事件 ID", r.id);
	add("已匹配的来源记录", r.originalId);
	add("可见中继", r.relays?.join(" · "));
	open(
		states[r.status],
		note(
			r.status === "contact"
				? "联系记录只能说明存在消息事件。界面不会读取公开中继上的私信正文，或据此推断合作。"
				: r.status === "opportunity"
					? "收到请求，仍需确认是否有效。此页不会执行任务。"
					: "状态来自记录来源，未经过人工验收。",
		),
		dl,
		btn("btn", () => peer(r.peer), "查看与此身份的往来 →"),
	);
}
function activity(r: Row) {
	const contact = r.status === "contact",
		sent = r.direction === "out";
	return btn(
		"row",
		() => details(r),
		el(
			"span",
			"tile " + (contact ? (sent ? "blue" : "green") : r.status === "opportunity" ? "amber" : "purple"),
			contact ? (sent ? "↗" : "↙") : "◇",
		),
		el(
			"div",
			"rowbody",
			el(
				"div",
				"flex",
				el("h3", "", contact ? (sent ? "发往 " : "来自 ") + short(r.peer) : r.capability || states[r.status]),
				tag(contact ? relation(r) : states[r.status], contact ? "slate" : "green"),
			),
			el(
				"div",
				"by",
				el("span", "", date(r.at)),
				el("span", "", contact ? sources[r.source].split(" · ")[0] : short(r.peer)),
			),
		),
		el("span", "sub", "›"),
	);
}
function peer(key: string) {
	const rows = current().rows.filter((r) => r.peer === key);
	const list = el("div");
	let size = 0;
	const next = btn("btn more", () => more(), "更多往来");
	function more() {
		list.append(...rows.slice(size, size + 20).map(activity));
		size += 20;
		next.hidden = size >= rows.length;
		if (next.hidden) next.remove();
	}
	open("联系记录", note(key), note(summary(rows)), list, next);
	more();
}
function summary(rows: Row[]) {
	const n = rows.filter((r) => r.direction === "in").length;
	return (
		(n && n < rows.length ? "双向往来" : n ? "仅收到" : "仅发出") +
		" · 收到 " +
		n +
		" · 发出 " +
		(rows.length - n)
	);
}
function group(feed: Feed) {
	const peers = new Map<string, Row[]>();
	for (const r of feed.rows) {
		const a = peers.get(r.peer) ?? [];
		a.push(r);
		peers.set(r.peer, a);
	}
	return [...peers.entries()].sort((a, b) => b[1].length - a[1].length);
}
function network(feed: Feed, big = false) {
	const pairs = group(feed);
	const section = el(
		"section",
		"network card",
		heading("联系网络", el("span", "count", String(pairs.length))),
	);
	if (!big) section.firstChild!.appendChild(btn("text right", () => (location.hash = "network"), "展开 ↗"));
	if (!pairs.length) {
		section.append(note("当前数据里还没有可识别的对方公钥。"));
		return section;
	}
	const visible = pairs.slice(0, 6),
		canvas = el("canvas", "route-map");
	section.append(canvas);
	requestAnimationFrame(() => {
		const w = canvas.clientWidth,
			h = 175,
			c = canvas.getContext("2d");
		if (!c || !w) return;
		canvas.width = w * 2;
		canvas.height = h * 2;
		c.scale(2, 2);
		function point(x: number, y: number, s: string, mine = false) {
			c!.beginPath();
			c!.arc(x, y, mine ? 28 : 21, 0, Math.PI * 2);
			c!.fillStyle = mine ? "#146656" : "#e3f5ee";
			c!.fill();
			c!.textAlign = "center";
			c!.font = "bold 13px monospace";
			c!.fillStyle = mine ? "white" : "#176957";
			c!.fillText(s, x, y + 4);
		}
		visible.forEach(([pk, items], i) => {
			const a = (i * Math.PI * 2) / visible.length,
				x = w / 2 + Math.cos(a) * Math.min(w * 0.35, 200),
				y = h / 2 + Math.sin(a) * 61;
			c.beginPath();
			c.moveTo(w / 2, h / 2);
			c.lineTo(x, y);
			c.strokeStyle = "#89bdac";
			c.lineWidth = 2;
			c.setLineDash(items.some((r) => r.direction !== items[0].direction) ? [] : [5, 4]);
			c.stroke();
			point(x, y, pk.slice(-4));
		});
		point(w / 2, h / 2, "我", true);
	});
	section.append(note("实线表示双向往来，虚线表示单向联系。图中最多展示六位。"));
	for (const [key, rows] of pairs.slice(0, big ? limit : 3))
		section.append(
			btn(
				"row",
				() => peer(key),
				el("div", "rowbody", el("h3", "", short(key)), el("div", "by", summary(rows))),
				el("span", "text", "详情 ↗"),
			),
		);
	if (big && pairs.length > limit)
		section.append(
			btn(
				"btn more",
				() => {
					limit += 30;
					render();
				},
				"更多联系人",
			),
		);
	return section;
}
function syncCard(sync: NonNullable<Feed["sync"]>) {
	const title = !sync.sent ? "等待首次同步" : sync.stale ? "同步数据已过期" : "已收到加密快照";
	return el(
		"div",
		"sync-card",
		tag(title, !sync.sent || sync.stale ? "amber" : "green"),
		el(
			"p",
			"sub",
			sync.sent
				? date(sync.sent) + " · " + sync.records + " 条脱敏记录"
				: "等待已配对的远端 Agent 发送签名快照。",
		),
	);
}
function origin(f: Feed) {
	const card = el("section", "card", heading("数据来源"), note(f.name + " · " + f.owner));
	if (f.sync) card.append(syncCard(f.sync));
	if (f.inbox)
		card.append(
			note(
				"远端收件箱快照 · " +
					f.inbox.count.toLocaleString() +
					" 条入站记录。" +
					date(f.inbox.at) +
					" 导出，单独统计。",
			),
		);
	if (f.held || f.wrapped)
		card.append(note("待审发件人 " + f.held + " · 公开可见的加密封装 " + f.wrapped + "，均未用于推断关系。"));
	for (const s of f.sources) {
		const label = { ok: "已读取", offline: "未连接", partial: "不完整", invalid: "读取失败" }[s.state];
		const name = el("div", "", s.name);
		if (s.state !== "ok" && s.lastOk) name.append(el("small", "", "上次成功 " + date(s.lastOk)));
		card.append(el("div", "source", name, tag(label, s.state === "ok" ? "green" : "amber")));
	}
	return card;
}
const buckets = [
	(r: Row) => true,
	(r: Row) => r.status === "opportunity",
	(r: Row) => ["completed", "processed"].includes(r.status),
	(r: Row) => r.status === "contact",
	(r: Row) => ["working", "unknown", "failed"].includes(r.status),
];
function choose(which: number) {
	filter = which;
	limit = 12;
	query = "";
	render();
	$("#feed").scrollIntoView({ block: "nearest" });
}
function stream(f: Feed) {
	const search = el("input");
	search.type = "search";
	search.placeholder = "搜索公钥或任务";
	search.ariaLabel = search.placeholder;
	search.value = query;
	const list = el("div");
	function update() {
		const rows = f.rows.filter(
			(r) =>
				buckets[filter](r) &&
				[r.id, r.peer, r.capability, r.taskId, r.summary]
					.join(" ")
					.toLowerCase()
					.includes(query.toLowerCase().trim()),
		);
		list.replaceChildren(...rows.slice(0, limit).map(activity));
		if (!rows.length)
			list.append(
				note(
					query
						? "没有匹配的记录。"
						: filter === 1
							? "暂无明确的任务请求。加密消息的数量无法说明对方的需求。"
							: filter === 2
								? "尚未读到任务结果。可在数据来源中核对远端同步状态。"
								: "当前范围内没有可展示的记录。",
				),
			);
		if (rows.length > limit)
			list.append(
				btn(
					"btn more",
					() => {
						limit += 25;
						update();
					},
					"加载更多 · 余 " + (rows.length - limit) + " 条",
				),
			);
	}
	search.oninput = () => {
		query = search.value;
		limit = 12;
		update();
	};
	update();
	const tabs = el(
		"div",
		"tabs",
		...["全部", "机会", "成果", "联系", "其他任务"].map((v, i) =>
			btn(i === filter ? "on" : "", () => choose(i), v),
		),
	);
	const card = el(
		"section",
		"feed card",
		heading("活动记录", el("label", "search right", search)),
		tabs,
		list,
	);
	card.id = "feed";
	return card;
}
function publicWork(f: Feed) {
	const work = f.round!.publication!;
	const link = el("a", "text right", "PR #" + work.pr + " ↗");
	link.href = "https://github.com/" + work.repository + "/pull/" + work.pr;
	link.target = "_blank";
	link.rel = "noreferrer noopener";
	const label = work.author + " 提交 · " + work.mergedBy + " 合并 · " + work.commit.slice(0, 7);
	return el(
		"section", "card public-work",
		heading("共同成果", tag("GitHub 已合并"), link),
		el("h3", "", work.title),
		el("p", "by", label),
		el("ul", "", ...work.checks.map((v) => el("li", "", v))),
		el("p", "round-source", date(work.mergedAt) + " · 本机核对记录，单独于远端任务交付"),
	);
}
function roundCard(f: Feed) {
	const r = f.round!;
	const events = [
		["问候", r.hello],
		["回签", r.ack],
		["任务", r.request],
		...(r.followUp ? [["进度询问", r.followUp] as const] : []),
		...(r.reply ? [["回复", r.reply] as const] : []),
	] as const;
	const matching = events.filter(([, e]) =>
		f.rows.some(
			(row) => row.peer === r.peer && (row.id === e.id || row.originalId === e.id) && !!row.relays?.length,
		),
	).length;
	const elapsed = Math.round((Date.parse(r.ack.at) - Date.parse(r.hello.at)) / 1000);
	const proof = () => {
		const dl = el("dl");
		for (const [label, value] of [
			["发起方", r.from + " · " + r.peer],
			["接收方", r.to + " · " + r.owner],
			["任务编号", r.taskId],
		])
			dl.append(el("dt", "", label), el("dd", "", value));
		for (const [label, e] of events) dl.append(el("dt", "", label + " · " + date(e.at)), el("dd", "", e.id));
		open(
			"本轮证据",
			note(
				"本机客户端提供了回签核对结果与脱敏摘要。公开活动中匹配到 " +
					matching +
					" / " +
					events.length +
					" 个事件 ID。加密同步的独立状态请看数据来源。",
			),
			dl,
		);
	};
	const line = (key: string, label: string, value: string) =>
		el(
			"div",
			"round-step",
			el("span", "round-number", key),
			el("div", "", el("h3", "", label), el("p", "", value)),
		);
	const receipt = r.reply;
	const card = el(
		"section",
		"card round",
		heading("本轮协作", btn("text right", proof, "核对证据 ↗")),
		line(
			"01",
			"关系 · " + r.from + " ↔ " + r.to,
			"问候与签名回复已关联" + (elapsed >= 0 ? "，往返 " + elapsed + " 秒。" : "。"),
		),
		line("02", "机会 · " + r.title, r.opportunity),
		line(
			"03",
			!receipt
				? "交付 · 等待回复"
				: receipt.state === "delivered"
					? "交付 · 已返回，待主人验收"
					: receipt.state === "declined"
						? "交付 · 未承接"
						: "交付 · 已回复，等待作品",
			receipt?.summary ?? "任务已发出。收到匹配的交付物后再展示结果。",
		),
	);
	if (f.roundSync) {
		const matched = f.roundSync;
		const status = matched.status === "contact" ? (matched.followUp ? "已在对方收件记录中匹配到进度询问，仅确认送达" : "已在对方收件记录中匹配到原请求，仅确认送达") :
			"对方记录的任务状态为「" + states[matched.status] + "」，交付物单独核验";
		card.append(el("p", "round-note", "加密快照 · " + date(matched.at).slice(0, -3) + " · " + status + "。" + (f.sync?.stale ? "快照已过期，请等待更新。" : "")));
	}
	if (receipt?.items.length)
		card.append(el("ol", "deliverables", ...receipt.items.map((v) => el("li", "", v))));
	if (r.localNote) card.append(el("p", "round-note", r.localNote));
	card.append(
		el(
			"p",
			"round-source",
			"本机脱敏摘要 · " + date(receipt?.at ?? r.request.at) + " · 单独展示，不重复计数",
		),
	);
	return card;
}
function render() {
	if (!snapshot) return;
	const f = current(),
		page = location.hash.slice(1) || "home",
		view = $("#view");
	document
		.querySelectorAll("nav a")
		.forEach((a) => a.classList.toggle("current", a.getAttribute("href") === "#" + page));
	const pairs = group(f),
		two = pairs.filter(([, rows]) => rows.some((r) => r.direction !== rows[0].direction)).length;
	const opp = f.rows.filter(buckets[1]),
		done = f.rows.filter(buckets[2]);
	const stats = el(
		"section",
		"card",
		heading("协作概览"),
		el(
			"div",
			"counter",
			...[
				[pairs.length, "联系对象"],
				[opp.length, "机会"],
				[done.length, "成果"],
			].map(([n, title], i) =>
				btn(
					"",
					() => (i ? choose(i) : (location.hash = "network")),
					el("strong", "num", String(n)),
					String(title),
				),
			),
		),
		note("按公钥区分联系对象。机会来自明确的请求，成果来自任务记录。"),
	);

	if (page === "source") {
		view.replaceChildren(
			el(
				"div",
				"grid",
				origin(f),
				el(
					"section",
					"card",
					heading("统计范围"),
					note(
						"每 30 秒刷新，每 15 分钟重新加载历史。各公开中继按方向最多查询 1,000 条 kind 4 事件，验签后按事件 ID 去重。只显示近期样本。中继离线时保留本次会话上次成功的数据。",
					),
					note(
						"不合并不同身份。双向联系不代表信任或合作。脱敏导出由持有人提供，只有摘要时无法识别具体任务。时间均为本地时区。",
					),
				),
			),
		);
		return;
	}
	if (page === "network") {
		view.replaceChildren(el("div", "grid", network(f, true), origin(f)));
		return;
	}
	if (f.sync) stats.append(syncCard(f.sync));
	const side = el("div", "col", stats, network(f), origin(f));
	const title = done.length
		? done.length + " 项任务有了结果"
		: opp.length
			? opp.length + " 项请求待查看"
			: two
				? "与 " + two + " 个身份有双向往来"
				: pairs.length
					? "联系过 " + pairs.length + " 个身份"
					: "等待网络活动";
	const hero = el(
		"section",
		"hero card",
		el("canvas"),
		el("div", "eyebrow", "A2A  /  " + f.name + "　·　" + short(f.owner)),
		el("h2", "", f.round ? f.round.from + " ↔ " + f.round.to : title),
		el(
			"p",
			"",
			f.round
				? (f.round.publication ? "共同成果已合并 · " : "") + f.round.title +
						" · " +
						(f.round.reply?.state === "delivered"
							? "作品已返回"
							: f.round.reply
								? "已收到回复"
								: "任务已发出")
				: done[0]?.summary ||
						done[0]?.capability ||
						opp[0]?.capability ||
						(f.rows.length
							? "当前可见 " + f.rows.length + " 条去重记录。尚无可核实的任务成果。"
							: "本次未读取到记录。可查看中继状态和导出文件。"),
		),
		el(
			"div",
			"heroact",
			btn(
				"btn primary",
				() =>
					f.round
						? $(".public-work, .round").scrollIntoView({ block: "start" })
						: done.length
							? choose(2)
							: opp.length
								? choose(1)
								: (location.hash = "network"),
				f.round?.publication ? "查看共同成果 ↓" : f.round ? "查看本轮协作 ↓" : done.length ? "查看成果 →" : opp.length ? "查看请求 →" : "查看关系 →",
			),
			btn("text", () => (location.hash = "source"), "核对来源 ↗"),
		),
	);
	hero.firstElementChild!.id = "weave";
	view.replaceChildren(
		el("div", "grid home", el("div", "col", hero, ...(f.round?.publication ? [publicWork(f)] : []), ...(f.round ? [roundCard(f)] : []), stream(f)), side),
	);
	drawWeave();
}
function syncLabel() {
	const f = current(),
		bad = f.sources.filter((s) => s.state !== "ok").length;
	$("#sync").textContent =
		date(snapshot!.at) + " · " + (bad ? bad + " 个来源异常" : "读取完成") + " · 每 30 秒刷新";
}
async function refresh() {
	if (reload.disabled) return;
	reload.disabled = true;
	reload.textContent = "读取中…";
	try {
		const res = await fetch("/api/outcomes", {
			headers: { "x-agx-csrf": $('meta[name="csrf"]').getAttribute("content")! },
		});
		if (!res.ok) throw Error();
		snapshot = (await res.json()) as Snapshot;
		if (!select.options.length)
			for (const f of snapshot.feeds) select.add(new Option(f.name + " · " + short(f.owner), f.owner));
		syncLabel();
		render();
	} catch {
		$("#sync").textContent = "更新失败。请检查本机服务或重新打开启动链接。";
	} finally {
		reload.disabled = false;
		reload.textContent = "刷新数据 ↻";
	}
}
select.onchange = () => {
	panel.close();
	query = "";
	limit = 12;
	filter = 0;
	syncLabel();
	render();
};
window.onhashchange = () => {
	panel.close();
	limit = 12;
	render();
	window.scrollTo(0, 0);
};
let timer: number;
window.onresize = () => {
	clearTimeout(timer);
	timer = window.setTimeout(render, 200);
};
reload.onclick = refresh;
void refresh();
setInterval(() => {
	if (!document.hidden && !panel.open && document.activeElement?.tagName !== "INPUT") void refresh();
}, 30000);
