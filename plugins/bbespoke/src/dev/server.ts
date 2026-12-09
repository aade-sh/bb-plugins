// Server side of page snapshots: stores the scrambled, compressed copies the
// page sends (the newest ten), asks open pages for one, hands back the latest,
// and deletes them all when the audit has fetched what it needs. Snapshots
// never contain readable text: the page scrambles first.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import {
  SNAPSHOT_REQUEST_CHANNEL,
  SNAPSHOTS_KEPT,
  snapshotContract,
  type SavedSnapshot,
  type SnapshotMeta,
} from "./snapshot-contract.ts";

interface Row {
  id: number;
  meta: string;
  gzip_base64: string;
}

export function registerSnapshots(bb: BbPluginApi) {
  const db = bb.storage.database();
  bb.storage.migrate(db, [
    `CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, meta TEXT NOT NULL, gzip_base64 TEXT NOT NULL)`,
  ]);
  const insert = db.prepare("INSERT INTO snapshots (meta, gzip_base64) VALUES (?, ?)");
  const prune = db.prepare("DELETE FROM snapshots WHERE id NOT IN (SELECT id FROM snapshots ORDER BY id DESC LIMIT ?)");
  const latest = db.prepare("SELECT id, meta, gzip_base64 FROM snapshots ORDER BY id DESC LIMIT 1");
  const clear = db.prepare("DELETE FROM snapshots");

  bb.rpc.register(snapshotContract, {
    "snapshot.request"() {
      bb.realtime.publish(SNAPSHOT_REQUEST_CHANNEL, { at: Date.now() });
      return { requested: true as const };
    },
    "snapshot.save"({ gzipBase64, meta }: { gzipBase64: string; meta: SnapshotMeta }) {
      const result = insert.run(JSON.stringify(meta), gzipBase64);
      prune.run(SNAPSHOTS_KEPT);
      bb.log.info(`page snapshot ${String(result.lastInsertRowid)} saved (${gzipBase64.length} chars)`);
      return { id: Number(result.lastInsertRowid) };
    },
    "snapshot.latest"(): SavedSnapshot | { id: null } {
      const row = latest.get() as Row | undefined;
      if (!row) return { id: null };
      return { id: row.id, meta: JSON.parse(row.meta) as SnapshotMeta, gzipBase64: row.gzip_base64 };
    },
    "snapshot.clear"() {
      return { deleted: clear.run().changes };
    },
    "snapshot.ping"() {
      return { ok: true };
    },
  });
}
