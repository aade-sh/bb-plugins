// Server side of page snapshots: stores the scrambled, compressed copies the
// page sends (the newest ten), asks open pages for one, lists and fetches copies,
// and deletes them all when the audit has fetched what it needs. Snapshots
// never contain readable text: the page scrambles first.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import {
  SNAPSHOT_REQUEST_CHANNEL,
  SNAPSHOTS_KEPT,
  snapshotContract,
  type SnapshotListItem,
  type SnapshotMeta,
  type SnapshotResult,
} from "./snapshot-contract.ts";

interface SnapshotRow {
  id: number;
  meta: string;
  gzip_base64: string;
}

type ListRow = Pick<SnapshotRow, "id" | "meta"> & { size: number };

function readSnapshot(row: SnapshotRow | undefined): SnapshotResult {
  if (!row) return { id: null };
  return { id: row.id, meta: JSON.parse(row.meta) as SnapshotMeta, gzipBase64: row.gzip_base64 };
}

export function registerSnapshots(bb: BbPluginApi) {
  const db = bb.storage.database();
  bb.storage.migrate(db, [
    `CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, meta TEXT NOT NULL, gzip_base64 TEXT NOT NULL)`,
  ]);
  const insert = db.prepare("INSERT INTO snapshots (meta, gzip_base64) VALUES (?, ?)");
  const prune = db.prepare("DELETE FROM snapshots WHERE id NOT IN (SELECT id FROM snapshots ORDER BY id DESC LIMIT ?)");
  const latest = db.prepare("SELECT id, meta, gzip_base64 FROM snapshots ORDER BY id DESC LIMIT 1");
  const list = db.prepare("SELECT id, meta, length(gzip_base64) AS size FROM snapshots ORDER BY id DESC");
  const get = db.prepare("SELECT id, meta, gzip_base64 FROM snapshots WHERE id = ?");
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
    "snapshot.latest"() {
      return readSnapshot(latest.get() as SnapshotRow | undefined);
    },
    "snapshot.list"(): SnapshotListItem[] {
      return (list.all() as ListRow[]).map(({ id, meta, size }) => ({ id, meta: JSON.parse(meta) as SnapshotMeta, size }));
    },
    "snapshot.get"({ id }: { id: number }) {
      return readSnapshot(get.get(id) as SnapshotRow | undefined);
    },
    "snapshot.clear"() {
      return { deleted: clear.run().changes };
    },
    "snapshot.ping"() {
      return { ok: true };
    },
  });
}
