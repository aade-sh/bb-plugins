// Info tab "Key docs" section: lists marked files from this thread's storage,
// newest first, using bb's own InfoSection / InfoList / InfoListRow primitives.
import { useMemo, type MouseEvent } from "react";
import {
  experimental_InfoList as InfoList,
  experimental_InfoListRow as InfoListRow,
  experimental_InfoSection as InfoSection,
  experimental_useThreadStorageFiles as useThreadStorageFiles,
  useBbNavigate,
  type ExperimentalThreadInfoProps,
} from "@get-bb/plugin-sdk/app";
import { HoverTip } from "../sidebar/HoverTip.tsx";
import { KeyDocIcon } from "./icons.tsx";
import { docIconKind, splitDocPath, visibleKeyDocs, type KeyDoc } from "./model.ts";
import { useKeyDocs } from "./use-key-docs.ts";

const ROW_LIMIT = 5;

function UnpinButton({ onUnpin }: { onUnpin: () => void }) {
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onUnpin();
  };
  return (
    <HoverTip text="Unpin" className="relative z-10 flex shrink-0" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        data-bbespoke-keydoc-unpin=""
        aria-label="Unpin"
        onClick={onClick}
        className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] outline-none focus-visible:ring-1 focus-visible:ring-sidebar-ring"
      >
        <KeyDocIcon name="pin-off" className="size-3" />
      </button>
    </HoverTip>
  );
}

function KeyDocRow({ doc, onOpen, onUnpin }: { doc: KeyDoc; onOpen: () => void; onUnpin: () => void }) {
  const { name, folder } = splitDocPath(doc.path);
  return (
    <InfoListRow
      leading={<KeyDocIcon name={docIconKind(name)} className="size-3" />}
      name={name}
      title={doc.path}
      context={folder}
      onSelect={onOpen}
      trailing={<UnpinButton onUnpin={onUnpin} />}
    />
  );
}

export function KeyDocsSection({ threadId }: ExperimentalThreadInfoProps) {
  const { docs, unpin } = useKeyDocs(threadId);
  const storage = useThreadStorageFiles(threadId, { enabled: docs.length > 0 });
  const navigate = useBbNavigate();

  const visible = useMemo(
    () => visibleKeyDocs(docs, storage.status === "ready" ? storage.files : null),
    [docs, storage],
  );

  if (visible.length === 0) return null;

  const openDoc = (path: string) => {
    navigate.experimental_openFilePreview({
      target: { kind: "thread-storage", threadId, path },
      location: null,
    });
  };

  return (
    <InfoSection label="Key docs" count={visible.length}>
      <InfoList
        items={visible}
        getKey={(doc) => doc.path}
        limit={ROW_LIMIT}
        renderItem={(doc) => <KeyDocRow doc={doc} onOpen={() => openDoc(doc.path)} onUnpin={() => unpin(doc.path)} />}
      />
    </InfoSection>
  );
}
