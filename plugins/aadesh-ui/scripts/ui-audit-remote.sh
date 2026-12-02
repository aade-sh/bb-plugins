#!/bin/sh
# One UI audit run against the live app: turn "Dev · Page snapshots" on, ask
# the open bb page for a scrambled snapshot, fetch it from the bb server host,
# then turn the setting off and delete the server's copies, and audit the
# snapshot with this checkout's built CSS.
#
# Usage: scripts/ui-audit-remote.sh <ssh-host> <out-dir>
set -eu

HOST=$1
OUT=$2
HERE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
mkdir -p "$OUT"

BB='export PATH="$HOME/.local/bin:$PATH"; bb'
# Snapshots are on only for this run, and none stay on the server afterwards.
ssh "$HOST" "$BB plugin config aadesh-ui set devSnapshots true >/dev/null"
trap 'ssh "$HOST" "$BB plugin config aadesh-ui set devSnapshots false >/dev/null; $BB plugin rpc call aadesh-ui snapshot.clear >/dev/null"' EXIT
# Let open pages pick up the setting, then ask; capture and upload take about a second.
sleep 2
ssh "$HOST" "$BB plugin rpc call aadesh-ui snapshot.request >/dev/null"
sleep 3
ssh "$HOST" "$BB plugin rpc call aadesh-ui snapshot.latest --json" > "$OUT/latest.json"

python3 - "$OUT" <<'EOF'
import base64, gzip, json, sys
from pathlib import Path
out = Path(sys.argv[1])
data = json.loads((out / "latest.json").read_text())
result = data.get("result", data)
if result.get("id") is None:
    raise SystemExit("no snapshot: is 'Dev · Page snapshots' on and a bb window open?")
html = gzip.decompress(base64.b64decode(result["gzipBase64"])).decode("utf-8")
(out / f"snapshot-{result['id']}.html").write_text(html)
(out / "meta.json").write_text(json.dumps(result["meta"]))
(out / "latest-id").write_text(str(result["id"]))
(out / "latest.json").unlink()
EOF

ID=$(cat "$OUT/latest-id")
python3 "$HERE/ui-audit.py" "$OUT/snapshot-$ID.html" "$OUT/meta.json" "$HERE/../dist/app.css" > "$OUT/audit-$ID.json"
# Keep the findings, not the (scrambled) page copy.
rm -f "$OUT/snapshot-$ID.html"
echo "snapshot $ID audited: $OUT/audit-$ID.json"
