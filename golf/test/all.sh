#!/bin/sh
# Testa todos os buracos em 4 processos
cd "$(dirname "$0")"; G=${1:-6}; f=0
node contrato.mjs || exit 1
node fisica.mjs || exit 1
node partidas.mjs --curto || exit 1
node desempate.mjs || exit 1
node pecas.mjs || exit 1
node replay.mjs || exit 1
node saves.mjs || exit 1
node ritmo.mjs || exit 1
node tutorial.mjs || exit 1
node economia.mjs --curto || exit 1
node salas.mjs & p="$p $!"
node salas-partida.mjs & p="$p $!"
for k in 0 1 2 3; do node holes.mjs $(node -e "import('../src/holes.js').then(m=>console.log(m.HOLES.map((h,i)=>i).filter(i=>i%4==$k).join(',')))") $G & p="$p $!"; done
for x in $p; do wait $x || f=1; done; exit $f
