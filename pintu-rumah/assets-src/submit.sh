#!/usr/bin/env bash
# submit.sh <tool> <id> [key]: create_asset / revise_draft / update_asset with code from <id>.bank.txt and meta from <id>.meta.json
set -e; cd "$(dirname "$0")"; tool=$1; id=$2; key=${3:-}
args=$(python3 -c "
import json,sys
code=open('$id.bank.txt').read(); meta=json.load(open('$id.meta.json'))
a={'code':code,'meta':meta}
if '$tool'=='revise_draft': a={'key':'$key','code':code,'meta':meta}
if '$tool'=='update_asset': a['id']='$id'
print(json.dumps(a))")
cd /home/rival/Project/selfproject/animation-bank && npx tsx scripts/mcp-call.ts $tool "$args"
