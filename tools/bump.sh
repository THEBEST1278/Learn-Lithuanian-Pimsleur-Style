#!/bin/sh
# Publish a new version: bumps ?v= on every script in index.html, the offline cache name in sw.js,
# and version.json, which open apps check so they reload onto the new version by themselves.
# Run from the repo root after changing app files:   sh tools/bump.sh
set -e
V=$(grep -o '?v=[0-9]*' index.html | head -1 | cut -d= -f2); N=$((V + 1))
sed -i "s/?v=$V/?v=$N/g" index.html
C=$(grep -o 'lithuanian-ear-shell-v[0-9]*' sw.js | grep -o '[0-9]*$')
sed -i "s/lithuanian-ear-shell-v$C/lithuanian-ear-shell-v$((C + 1))/" sw.js
printf '{ "v": %s }\n' "$N" > version.json
echo "version $N"
# Recordings that changed under the same name are listed, so devices that saved the old ones drop them.
git diff --name-only --diff-filter=M HEAD -- audio/male audio/female | N=$N node -e '
const fs = require("fs"), f = "app/audio-fixed.js", src = fs.readFileSync(f, "utf8"), at = src.indexOf("{");
const list = JSON.parse(src.slice(at, src.lastIndexOf("}") + 1));
const ids = fs.readFileSync(0, "utf8").split("\n").filter(x => x.endsWith(".mp3")).map(x => x.split("/").pop().slice(0, -4));
for (const id of ids) list[id] = +process.env.N;
if (ids.length) fs.writeFileSync(f, src.slice(0, at) + JSON.stringify(list) + ";\n");'
