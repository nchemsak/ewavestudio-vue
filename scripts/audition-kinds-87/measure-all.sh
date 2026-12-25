# Measures every rendered zip of stems in LV_DIR/wav (each is deleted once measured) into
# LV_DIR/levels.json, three at a time: bash measure-all.sh LV_DIR
HERE=$(cd "$(dirname "$0")" && pwd); L=$1; mkdir -p "$L/m"
ls "$L"/wav/*.zip 2>/dev/null | xargs -P 3 -I{} sh -c 'b=$(basename "$1" .zip); python3 -I "$2/../audition-roll-song/measure.py" "$1" "$3/m/$b.json" > /dev/null || echo "failed: $b"' _ {} "$HERE" "$L"
python3 -I - "$L" <<'PY'
import glob, json, sys
L = sys.argv[1]; out = {}
for f in sorted(glob.glob(L + '/m/*.json')): out.update(json.load(open(f)))
json.dump(out, open(L + '/levels.json', 'w'), indent=1); print(len(out), 'measured')
PY
