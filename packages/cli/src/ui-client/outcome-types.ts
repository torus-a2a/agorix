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
export interface Feed {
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
