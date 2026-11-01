#!/usr/bin/env bash
# Start or restart ONLY this app (port 3210), fully detached, plus a small keep-alive that restarts it if another
# process kills it. Never touches other servers (e.g. :3100, :4317): we only kill PIDs whose cwd is this app dir.
# Usage: scripts/serve.sh [restart|stop|status]
set -u
APP=/workspace/thebigideas/app; export PATH=/workspace/thebigideas/.node/bin:$PATH; PORT=3210
LOG=/tmp/tbi-server.log; KPID=/tmp/tbi-keepalive.pid
ours() { for p in $(pgrep -f "next|cross-env|npm"); do [ "$(readlink /proc/$p/cwd 2>/dev/null)" = "$APP" ] && echo $p; done; }
up() { curl -s -o /dev/null --max-time 5 "http://127.0.0.1:$PORT/robots.txt"; }
start() { cd "$APP" && PORT=$PORT setsid -f nohup npm start >> "$LOG" 2>&1 < /dev/null; for i in $(seq 1 30); do up && return 0; sleep 1; done; return 1; }
stop_keepalive() { [ -f "$KPID" ] && kill "$(cat "$KPID")" 2>/dev/null; rm -f "$KPID"; }
case "${1:-restart}" in
  stop) stop_keepalive; for p in $(ours); do kill $p 2>/dev/null; done; echo stopped ;;
  status) up && echo "up on :$PORT" || echo "down"; [ -f "$KPID" ] && kill -0 "$(cat "$KPID")" 2>/dev/null && echo "keep-alive pid $(cat "$KPID")" ;;
  keepalive) # internal: loop, restart only if our app is not answering
    echo $$ > "$KPID"; while sleep 15; do up || { echo "[$(date +%T)] keep-alive: :$PORT down, restarting" >> "$LOG"; for p in $(ours); do kill $p 2>/dev/null; done; sleep 1; start; }; done ;;
  restart) stop_keepalive; for p in $(ours); do kill $p 2>/dev/null; done; sleep 2; : > "$LOG"; start && echo "up on :$PORT" || { echo "failed to start; see $LOG"; exit 1; }
    setsid -f bash "$APP/scripts/serve.sh" keepalive > /dev/null 2>&1 < /dev/null; sleep 1; echo "keep-alive started" ;;
esac
