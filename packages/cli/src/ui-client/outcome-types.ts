export type Row = {
	id: string;
	originalId?: string;
	peer: string;
	at: string;
	direction: "in" | "out";
	source: "nostr" | "history" | "poll" | "journal" | "export" | "sync";
	status: "contact" | "opportunity" | "completed" | "processed" | "failed" | "unknown" | "working";
	capability?: string;
	taskId?: string;
	summary?: string;
	digest?: string;
	relays?: string[];
};
type Evidence = { id: string; at: string };
export type Round = {
	schema: "agorix.round/1";
	owner: string;
	peer: string;
	from: string;
	to: string;
	title: string;
	opportunity: string;
	taskId: string;
	hello: Evidence;
	ack: Evidence;
	request: Evidence;
	followUp?: Evidence;
	localNote?: string;
	publication?: {
		repository: string;
		pr: number;
		commit: string;
		author: string;
		mergedBy: string;
		mergedAt: string;
		title: string;
		checks: string[];
	};
	reply?: Evidence & { state: "received" | "declined" | "delivered"; summary: string; items: string[] };
};
export interface Feed {
	round?: Round;
	roundSync?: { status: Row["status"]; at: string; followUp?: boolean };
	name: string;
	owner: string;
	rows: Row[];
	sources: { name: string; state: "ok" | "partial" | "offline" | "invalid"; lastOk?: string }[];
	inbox?: { at: string; count: number };
	sync?: { sent?: string; records: number; stale: boolean };
	held: number;
	wrapped: number;
}
export interface Snapshot {
	at: string;
	feeds: Feed[];
}
