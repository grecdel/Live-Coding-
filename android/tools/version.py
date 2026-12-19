#!/usr/bin/env python3
"""Vérifie que la version est la même partout et écrit version.json (lu par l'appli pour proposer les mises à jour).
Sources : js/changelog.js (1re entrée), android/tools/apkbuild.py, android/play/build.gradle."""
import json, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
txt = (root / 'js/changelog.js').read_text(encoding='utf-8')
log = json.loads(txt[txt.index('PULSE_CHANGELOG =') + 17:].strip().rstrip(';'))
name = log[0]['version']
apk = (root / 'android/tools/apkbuild.py').read_text(encoding='utf-8')
gradle = (root / 'android/play/build.gradle').read_text(encoding='utf-8')
a_name = re.search(r"VERSION_NAME = '([^']+)'", apk).group(1)
a_code = int(re.search(r"VERSION_CODE = (\d+)", apk).group(1))
g_name = re.search(r"versionName '([^']+)'", gradle).group(1)
g_code = int(re.search(r"versionCode (\d+)", gradle).group(1))
if not (name == a_name == g_name and a_code == g_code):
    sys.exit(f"✗ Versions différentes : changelog {name}, apkbuild {a_name}/{a_code}, gradle {g_name}/{g_code}")
out = {'version': name, 'code': a_code, 'date': log[0].get('date', ''), 'notes': log[0]['notes']}
(root / 'version.json').write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f"✓ version {name} (code {a_code}) → version.json")
