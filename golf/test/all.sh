#!/bin/sh
# Testa todos os buracos em 4 processos
cd "$(dirname "$0")"; G=${1:-6}; f=0
for a in 0,4,8,12,16,20,24 1,5,9,13,17,21 2,6,10,14,18,22 3,7,11,15,19,23; do node holes.mjs $a $G & p="$p $!"; done
for x in $p; do wait $x || f=1; done; exit $f
