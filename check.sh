#!/bin/bash
# local: tsc, tests, build, restart server on :3210, e2e
set -eo pipefail
cd /workspace/thebigideas/app && export PATH=/workspace/thebigideas/.node/bin:$PATH
npx tsc --noEmit
npm test 2>&1 | grep -E "^ℹ (pass|fail)|not ok"
npm run build > /tmp/tbi-build.log 2>&1 || { tail -30 /tmp/tbi-build.log; exit 1; }
pid=$(ss -ltnp | grep ':3210' | grep -o 'pid=[0-9]*' | cut -d= -f2 | head -1 || true); if [ -n "$pid" ]; then kill $pid; sleep 2; fi
(PORT=3210 nohup npm start > /tmp/tbi-server.log 2>&1 &)
for i in $(seq 30); do curl -s -o /dev/null localhost:3210/ -A check-bot && break; sleep 1; done
node scripts/e2e.mjs 2>&1 | tail -8
