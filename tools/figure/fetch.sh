#!/bin/sh
# Downloads the body model from MakeHuman (released as CC0) and prepares it in .cache.
set -e
cd "$(dirname "$0")"
mkdir -p .cache/t
base=https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data
get() { [ -s "$2" ] || curl -sfL "$base/$1" -o "$2"; }
get 3dobjs/base.obj .cache/base.obj
get rigs/default.mhskel .cache/default.mhskel
get rigs/default_weights.mhw .cache/default_weights.mhw
for sex in male female; do
  for face in caucasian asian african; do
    get "targets/macrodetails/$face-$sex-young.target" ".cache/t/$face-$sex-young.target"
  done
  for muscle in min average max; do
    for weight in min average max; do
      a="universal-$sex-young-${muscle}muscle-${weight}weight.target"
      b="$sex-young-${muscle}muscle-${weight}weight-idealproportions.target"
      get "targets/macrodetails/$a" ".cache/t/$a"
      get "targets/macrodetails/proportions/$b" ".cache/t/$b"
    done
  done
done
cd .cache
python3 ../prep.py
python3 ../muscles.py
