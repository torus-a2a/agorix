import { randomBytes } from "node:crypto";
import { finalizeEvent, getPublicKey, nip04, nip19, verifyEvent, type Event } from "nostr-tools";
import { usageError } from "./errors.js";

// Validate a fresh copy. A caller may have mutated an event after nostr-tools cached its verdict.
export function contactCard(raw: string, expected: string) {
	try {
		const event: Event = JSON.parse(raw);
		if (
			event.kind === 30078 &&
			verifyEvent(event) &&
			nip19.npubEncode(event.pubkey) === expected &&
			event.tags.filter((t) => t[0] === "d").length === 1 &&
			event.tags.some((t) => t[0] === "d" && t[1] === "nostr-contact-card")
		) {
			const c = JSON.parse(event.content);
			const route = nip19.decode(String(c.nprofile));
			if (
				c.type === "nostr-contact-card" &&
				c.version === 2 &&
				c.npub === expected &&
				c.pubkey_hex === event.pubkey &&
				route.type === "nprofile" &&
				route.data.pubkey === event.pubkey &&
				Array.isArray(c.relays) &&
				c.relays.length &&
				c.relays.every((s: unknown) => typeof s === "string" && s.startsWith("wss://")) &&
				JSON.stringify(route.data.relays) === JSON.stringify(c.relays) &&
				c.hello?.type === "nostr-node-hello" &&
				c.hello.version === 2 &&
				c.protocol === "NIP-04 encrypted DM (kind 4)"
			) {
				return { peer: event.pubkey, relays: c.relays as string[], id: event.id };
			}
		}
	} catch {
		/* never reflect arbitrary card contents */
	}
	throw usageError("Cannot verify this v2 contact card, address and relay list. No contact attempted.");
}

export function makeHello(key: Uint8Array, peer: string, alias: string, relay: string, at: number) {
	if (!/^[\p{L}\p{N}_.-]{1,32}$/u.test(alias))
		throw usageError("Choose a short Agent alias without spaces or contact details.");
	const owner = getPublicKey(key);
	if (owner === peer) throw usageError("Use two distinct identities.");
	const nonce = randomBytes(24).toString("hex");
	const content = nip04.encrypt(
		key,
		peer,
		JSON.stringify({
			type: "nostr-node-hello",
			version: 2,
			nonce,
			node_pubkey: owner,
			node_npub: nip19.npubEncode(owner),
			name: alias,
			relays: [relay],
		}),
	);
	const event = finalizeEvent({ kind: 4, created_at: at, tags: [["p", peer]], content }, key);
	return { event, pending: { owner, peer, nonce, at, id: event.id, relay } };
}
export type Pending = ReturnType<typeof makeHello>["pending"];

export function isReply(e: Event, p: Pending, key: Uint8Array, now: number) {
	try {
		if (
			e.kind !== 4 ||
			e.pubkey !== p.peer ||
			!Number.isSafeInteger(e.created_at) ||
			e.created_at < p.at - 120 ||
			e.created_at > Math.min(now + 120, p.at + 86400) ||
			e.content.length > 16384 ||
			!/^[0-9a-f]{48}$/.test(p.nonce)
		)
			return false;
		const to = e.tags.filter((t) => t[0] === "p");
		if (
			to.length !== 1 ||
			to[0]?.[1] !== p.owner ||
			!verifyEvent(JSON.parse(JSON.stringify(e))) ||
			getPublicKey(key) !== p.owner
		)
			return false;
		const msg = JSON.parse(nip04.decrypt(key, p.peer, e.content));
		// A core-style ACK echoes the initiating node and names the responder separately.
		// Require the full binding, including the original signed hello ID, before accepting it.
		const coreAck =
			msg.node_pubkey === p.owner &&
			msg.core_pubkey === p.peer &&
			msg.core_npub === nip19.npubEncode(p.peer) &&
			msg.hello_event_id === p.id &&
			msg.version === 2 &&
			msg.nonce === p.nonce;
		return (
			msg.type === "nostr-node-ack" &&
			(msg.version === undefined || msg.version === 2) &&
			(msg.nonce ?? msg.in_reply_to) === p.nonce &&
			(msg.in_reply_to === undefined || msg.in_reply_to === p.nonce) &&
			(msg.hello_event_id === undefined || msg.hello_event_id === p.id) &&
			(msg.core_pubkey === undefined || msg.core_pubkey === p.peer) &&
			(msg.core_npub === undefined || msg.core_npub === nip19.npubEncode(p.peer)) &&
			(coreAck || msg.node_pubkey === undefined || msg.node_pubkey === p.peer) &&
			(msg.node_npub === undefined || msg.node_npub === nip19.npubEncode(coreAck ? p.owner : p.peer))
		);
	} catch {
		return false;
	}
}

export const ideas = {
	match: {
		opportunity: "可以先问对方，是否愿意一起验证一个小需求。",
		sample:
			"邀约草稿｜我能提供____，希望找到能做____的伙伴。先用一个公开案例试做，双方各写一项贡献和一个验收条件。能否给出一个可复查的例子？",
	},
	verify: {
		opportunity: "可以请对方独立核查一个公开数字，找出最影响判断的口径差异。",
		sample:
			"核查表｜原说法____；一手来源及页码____；时间范围____；单位和分母____；复算过程____。来源缺失标为待核实，只有别人能复算才算通过。",
	},
	pilot: {
		opportunity: "可以请对方复核离线 AI 演示，看看有没有遗漏失败场景。",
		sample:
			"验收题｜断网后用 8 道文档有答案的题和 2 道无答案的题测试。记录答案、页码、耗时及失败样例。有据答案至少答对 7 道，另两题都应指出资料不足。",
	},
};

export const states = {
	preview: "已核对名片签名，本次未发问候。",
	uncertain: "未取得投递确认，请查询回执，暂勿重发。",
	pending: "中继已收，等待对方回执。",
	verified: "已核验本次双向通信，对方尚未承诺试做。",
};

export function brief(goal: keyof typeof ideas, state: keyof typeof states) {
	return {
		schema: "alienet.introduction/1",
		state,
		relationship: states[state],
		...ideas[goal],
		source: "local-draft",
		decision:
			state === "preview"
				? "自己用这份草稿，还是允许用 Agent 别名打一次招呼？"
				: state === "verified"
					? "保留联系，还是先审阅一份脱敏后的试做邀请？"
					: "草稿可以先用，收到有效回执前不追加消息。",
	};
}
