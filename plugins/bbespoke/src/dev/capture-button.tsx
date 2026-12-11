import { useRpc } from "@get-bb/plugin-sdk/app";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { capturePage } from "./capture.ts";
import type { snapshotContract } from "./snapshot-contract.ts";
import "./capture-button.css";

const BUTTON = '[data-footer-item="plugin:bbespoke/capture-page"] button';
const COUNTDOWN_MS = 3_000;
const FEEDBACK_MS = 4_000;

type Status = number | string | null;
export type BindCaptureAction = (action: (() => void) | undefined) => void;

export function SnapshotCapture({ bindAction }: { bindAction: BindCaptureAction }) {
  const rpc = useRpc<typeof snapshotContract>();
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    let active = true;
    let timer = 0;
    let deadline = 0;
    let saving = false;

    function finish(message: string) {
      if (!active) return;
      saving = false;
      setStatus(message);
      timer = window.setTimeout(() => setStatus(null), FEEDBACK_MS);
    }

    async function save() {
      try {
        const snapshot = await capturePage();
        if (!active) return;
        const { id } = await rpc.call("snapshot.save", snapshot);
        finish(`Saved #${id}`);
      } catch {
        finish("Failed");
      }
    }

    function tick() {
      const remaining = deadline - performance.now();
      if (remaining <= 0) {
        deadline = 0;
        saving = true;
        setStatus("Saving…");
        void save();
        return;
      }
      const seconds = Math.ceil(remaining / 1_000);
      setStatus(seconds);
      timer = window.setTimeout(tick, Math.ceil(remaining - (seconds - 1) * 1_000));
    }

    bindAction(() => {
      if (saving) return;
      window.clearTimeout(timer);
      if (deadline) {
        deadline = 0;
        setStatus(null);
        return;
      }
      deadline = performance.now() + COUNTDOWN_MS;
      tick();
    });

    return () => {
      active = false;
      window.clearTimeout(timer);
      bindAction(undefined);
    };
  }, [bindAction, rpc]);

  const button = status === null ? null : document.querySelector(BUTTON);
  return (
    <>
      <span data-bbespoke-capture-enabled className="sr-only" role="status">
        {typeof status === "number" ? `Capture in ${status}. Click again to cancel.` : status}
      </span>
      {button && createPortal(
        <span data-bbespoke-capture-status data-bbespoke-capture-message={typeof status === "string" || undefined} aria-hidden="true">
          {status}
        </span>,
        button,
      )}
    </>
  );
}
