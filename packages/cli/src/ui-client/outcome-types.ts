export type Row = {
	id: string;
	peer: string;
	at: string;
	direction: "in" | "out";
	source: "nostr" | "history" | "poll" | "journal" | "export";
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
	held: number;
	wrapped: number;
}
export interface Snapshot {
	at: string;
	feeds: Feed[];
}
