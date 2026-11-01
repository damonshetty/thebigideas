#!/usr/bin/env bash
# Start or restart ONLY this app (port 3210), fully detached, plus a keep-alive that restarts it if another process kills it.
# Never touches other servers (e.g. :3100, :4317): it only kills PIDs whose cwd is this app dir.
# Usage: scripts/serve.sh [restart|start|stop|status|build]
#   build: runs `npm run build` while holding the build lock, so the keep-alive pauses during the build.
# Keep-alive: health-checks every 15 s and restarts only after 3 failures in a row; it is paused while $LOCK exists.
# Log: appended to /tmp/tbi-server.log (never wiped).
set -u
APP=/workspace/thebigideas/app; export PATH=/workspace/thebigideas/.node/bin:$PATH; PORT=3210
LOG=/tmp/tbi-server.log; KPID=/tmp/tbi-keepalive.pid; LOCK=/tmp/tbi-build.lock
ours() { for p in $(pgrep -f "next|cross-env|npm"); do [ "$(readlink /proc/$p/cwd 2>/dev/null)" = "$APP" ] && echo $p; done; }
up() { curl -s -o /dev/null --max-time 5 -A tbi-keepalive "http://127.0.0.1:$PORT/robots.txt"; }
log() { echo "[$(date '+%F %T')] serve.sh: $*" >> "$LOG"; }
start() { cd "$APP" && PORT=$PORT setsid -f nohup npm start >> "$LOG" 2>&1 < /dev/null; for i in $(seq 1 30); do up && return 0; sleep 1; done; return 1; }
stop_app() { for p in $(ours); do kill $p 2>/dev/null; done; sleep 2; }
stop_keepalive() { [ -f "$KPID" ] && kill "$(cat "$KPID")" 2>/dev/null; rm -f "$KPID"; }
keepalive_on() { [ -f "$KPID" ] && kill -0 "$(cat "$KPID")" 2>/dev/null; }
start_keepalive() { keepalive_on || setsid -f bash "$APP/scripts/serve.sh" keepalive > /dev/null 2>&1 < /dev/null; }
case "${1:-restart}" in
  stop) stop_keepalive; stop_app; log stopped; echo stopped ;;
  status) up && echo "up on :$PORT" || echo down; keepalive_on && echo "keep-alive pid $(cat "$KPID")" || echo "keep-alive off"; [ -f "$LOCK" ] && echo "build lock held" ;;
  build) echo $$ > "$LOCK"; trap 'rm -f "$LOCK"' EXIT; log "build started (keep-alive paused)"; cd "$APP" && npm run build > /tmp/tbi-build.log 2>&1; rc=$?; log "build finished rc=$rc"; exit $rc ;;
  keepalive)
    echo $$ > "$KPID"; fails=0
    while sleep 15; do
      if [ -f "$LOCK" ]; then
        kill -0 "$(cat "$LOCK" 2>/dev/null)" 2>/dev/null || rm -f "$LOCK"  # stale lock from a dead build
        fails=0; continue
      fi
      if up; then fails=0; else fails=$((fails+1)); log "health check failed ($fails/3)"
        if [ $fails -ge 3 ]; then log "restarting after 3 failed checks"; stop_app; start && log "back up" || log "restart failed"; fails=0; fi
      fi
    done ;;
  start) up && echo "already up on :$PORT" || { start && echo "up on :$PORT" || { echo "failed to start; see $LOG"; exit 1; }; }; start_keepalive ;;
  restart) stop_keepalive; stop_app; log restart; start && echo "up on :$PORT" || { echo "failed to start; see $LOG"; exit 1; }; start_keepalive; echo "keep-alive on" ;;
esac
