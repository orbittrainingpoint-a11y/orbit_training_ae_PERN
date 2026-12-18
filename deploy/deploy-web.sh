#!/bin/bash
# Deploy the public website (apps/web) on the VPS. Installed as /root/orbit-ae-deploy/deploy-web.sh;
# expects the release archive at /root/orbit-ae-deploy/rel.tgz (git archive ... HEAD apps/web).
#
# Two build folders ("slots"): apps/web/.next and apps/web/.next-b. The running server reads its
# own slot and writes its page cache there; each deploy builds into the OTHER slot, then restarts
# pm2 onto it (NEXT_DIST_DIR, read by next.config.js). Building into the live folder used to race
# with the running server: ENOTEMPTY build failures, and pages cached by the old server during the
# build were served by the new one (65 stale pages on 18 Dec 2026).
# The previous slot stays on disk untouched, so rollback is a restart onto it (see the end).
set -e
cd /var/www/orbittraining-ae
D=/root/orbit-ae-deploy
W=apps/web
PORT=3010

cur=$(pm2 jlist | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{const p=JSON.parse(d).find(x=>x.name==="orbit-ae-web");process.stdout.write((p&&p.pm2_env.NEXT_DIST_DIR)||".next")})')
if [ "$cur" = ".next-b" ]; then new=.next; else new=.next-b; fi
echo "live slot: $cur, building into: $new"

tar xzf $D/rel.tgz -C /var/www/orbittraining-ae
# Fresh slot: no fetch cache (would render pre-edit API data) and no page cache from an older build.
rm -rf "$W/$new"

if ! NEXT_DIST_DIR=$new npm run build --workspace=apps/web > $D/build.log 2>&1 || [ ! -f "$W/$new/BUILD_ID" ]; then
  echo "BUILD FAILED - live site untouched (still on $cur)"; grep -E "Error|error" $D/build.log | head -20
  exit 1
fi

# --update-env takes this shell's environment; NODE_ENV is the process's only custom variable
# (site settings come from apps/web/.env, which Next loads itself).
switch_to() { NODE_ENV=production NEXT_DIST_DIR=$1 pm2 restart orbit-ae-web --update-env >/dev/null && pm2 save >/dev/null; }
healthy() {
  for i in $(seq 1 20); do
    [ "$(curl -s -o /dev/null -m 30 -w '%{http_code}' http://127.0.0.1:$PORT/)" = 200 ] && return 0
    sleep 2
  done
  return 1
}

switch_to "$new"
if healthy; then
  echo "BUILD OK, live on $new ($(cat $W/$new/BUILD_ID)); previous build kept in $cur"
else
  echo "NEW BUILD NOT ANSWERING - switching back to $cur"
  switch_to "$cur"
  healthy && echo "rolled back to $cur ($(cat $W/$cur/BUILD_ID))"
  exit 1
fi
# Manual rollback to the previous build:
#   NEXT_DIST_DIR=<previous slot> pm2 restart orbit-ae-web --update-env && pm2 save
