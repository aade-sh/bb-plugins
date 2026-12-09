// Server side of monitoring marks: one key per thread in the plugin's key-value
// store, the RPC calls the sidebar and the CLI use, and two agent tools so an
// agent can mark and clear its own thread. Every change is published, so open
// sidebars update at once.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { monitorContract, MONITORS_CHANNEL, type SetMonitorInput } from "./contract.ts";
import { cleanNote, isActive, parseUntil, type Monitor } from "./model.ts";

const PREFIX = "monitor:";

interface MonitorStore {
  set(threadId: string, until: unknown, note: unknown): Promise<Monitor>;
  clear(threadId: string): Promise<boolean>;
  list(): Promise<Monitor[]>;
}

function createStore(bb: BbPluginApi): MonitorStore {
  const kv = bb.storage.kv;
  const changed = () => bb.realtime.publish(MONITORS_CHANNEL, { at: Date.now() });
  return {
    async set(threadId, until, note) {
      const now = Date.now();
      const end = parseUntil(until, now);
      if (typeof end === "string") throw new Error(end);
      const monitor: Monitor = { threadId, until: end, note: cleanNote(note), setAt: now };
      await kv.set(PREFIX + threadId, monitor);
      changed();
      return monitor;
    },
    async clear(threadId) {
      const had = (await kv.get<Monitor>(PREFIX + threadId)) !== undefined;
      await kv.delete(PREFIX + threadId);
      if (had) changed();
      return had;
    },
    async list() {
      const now = Date.now();
      const monitors: Monitor[] = [];
      for (const key of await kv.list(PREFIX)) {
        const monitor = await kv.get<Monitor>(key);
        if (monitor && isActive(monitor, now)) monitors.push(monitor);
        else await kv.delete(key);
      }
      return monitors;
    },
  };
}

const MARK_INSTRUCTIONS = [
  "When you leave checks that continue in this thread after your turn ends (scheduled or recurring prompts, cron jobs, loops, wakeups, timers), call mark_monitoring.",
  "Give `until`, the time the last check runs (ISO 8601, or a span such as 90m, 24h or 2d), and a short `note` that says what you watch.",
  "The sidebar then shows that this thread is monitoring. Call clear_monitoring when you stop or finish the checks, or when the user tells you to stop them.",
  "Do not mark a wait that ends inside your turn.",
].join(" ");

function registerTools(bb: BbPluginApi, store: MonitorStore) {
  bb.agents.registerTool({
    name: "mark_monitoring",
    description: "Mark this thread as monitoring: checks continue after your turn until a given time. The BBespoke sidebar shows it.",
    instructions: MARK_INSTRUCTIONS,
    parameters: {
      type: "object",
      properties: {
        until: { type: "string", description: "When the last check runs: ISO 8601 time, or a span from now such as 90m, 24h, 2d (30 days at most)." },
        note: { type: "string", description: "What the checks watch, in a few words (120 characters at most)." },
      },
      required: ["until"],
      additionalProperties: false,
    },
    async execute(params: unknown, ctx) {
      const { until, note } = (params ?? {}) as { until?: unknown; note?: unknown };
      const monitor = await store.set(ctx.threadId, until, note);
      return `Marked as monitoring until ${new Date(monitor.until).toISOString()}.`;
    },
  });
  bb.agents.registerTool({
    name: "clear_monitoring",
    description: "Clear this thread's monitoring mark when its checks stop or finish.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    async execute(_params: unknown, ctx) {
      return (await store.clear(ctx.threadId)) ? "Monitoring mark cleared." : "This thread had no monitoring mark.";
    },
  });
}

export function registerMonitors(bb: BbPluginApi) {
  const store = createStore(bb);
  bb.rpc.register(monitorContract, {
    async "monitor.set"({ threadId, until, note }: SetMonitorInput) {
      return { monitor: await store.set(threadId.trim(), until, note) };
    },
    async "monitor.clear"({ threadId }: { threadId: string }) {
      return { cleared: await store.clear(threadId.trim()) };
    },
    async "monitor.list"() {
      return { monitors: await store.list() };
    },
  });
  // Agent tools are newer than some bb servers; the marks still work without them.
  try {
    registerTools(bb, store);
  } catch (error) {
    bb.log.warn(`monitoring tools unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
}
