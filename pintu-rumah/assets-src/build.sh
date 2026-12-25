#!/usr/bin/env bash
# build.sh <id>: <id>.head.tsx + _look.part + <id>.body.tsx → <id>.tsx (bank imports) and ../kit/bank/<id>.tsx (kit imports)
set -e; cd "$(dirname "$0")"; id=$1
look=_look.part; [ -f $id.look ] && look=$(cat $id.look); { cat $id.head.part; [ -f $id.nolook ] || cat $look; cat $id.body.part; } > $id.bank.txt
{ echo "// from animation-bank: $id v1 — do not edit here; update it in the bank (update_asset)"; sed "s#@bank/core/#../#g; s#@bank/assets/\([a-z-]*\)/v[0-9]*/asset#./\1#g" $id.bank.txt; } > ../kit/bank/$id.tsx
echo built $id
