#!/usr/bin/env bash
# Construction isolée Linux x86_64. Aucun secret de publication ni tâche Gradle.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
tools=$(realpath "${1:?dossier des trois archives}")
out=$(realpath -m "${2:?nouveau dossier de sortie}")
mkdir "$out"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git diff --quiet HEAD -- android/tools/test-only.sh android/tools/test_identity.py || { echo "Commit test tools before building" >&2; exit 1; }
git rev-parse HEAD > "$out/commit.txt"
git archive HEAD android/tools/test_identity.py android/src android/res/icon.png android/play index.html js css fonts version.json | tar -x -C "$work"
cd "$tools"
sha256sum -c - <<'HASH'
5d9ac77fb6ff43d9da518a337b4fcf8f9097113df531d99ccefe80ef7ce8250b  build-tools_r36_linux.zip
37607369a28c5b640b3a7998868d45898ebcb777565a0e85f9acf36f29631d2e  platform-36_r02.zip
378b5434cd1378bef6b2bc527b8c7f0ff2584b273830335bce54d6d0813c8584  bundletool.jar
HASH
unzip -q build-tools_r36_linux.zip -d "$work"
unzip -q platform-36_r02.zip android-36/android.jar -d "$work"
cd "$work"
bt="$work/android-16"
sdk="$work/android-36/android.jar"
bundle(){ java -jar "$tools/bundletool.jar" "$@"; }
sign(){ java -m jdk.jartool/sun.security.tools.jarsigner.Main "$@"; }
mkdir -p classes module/{manifest,dex,assets/www} res/drawable
cp -r index.html css js fonts module/assets/www/
cp android/res/icon.png res/drawable/
python3 - <<'PY'
from pathlib import Path
import json,re
g=Path('android/play/build.gradle').read_text()
v=json.loads(Path('version.json').read_text())
for k,x in [('versionCode',v['code']),('versionName',repr(v['version'])),('minSdk',24),('targetSdk',36),('applicationId',"'io.github.grecdel.pulsecode'")]:
 if not re.search(r'^\s*'+k+r'\s+'+re.escape(str(x))+r'\s*$',g,re.M):raise ValueError(k)
s=Path('android/play/src/main/AndroidManifest.xml').read_text()
# Seule la copie temporaire reçoit cette identité. Les classes Java restent dans leur namespace.
s=s.replace('<manifest ', '<manifest package="io.github.grecdel.pulsecode.schooltest" ',1)
s=s.replace('android:name=".MainActivity"', 'android:name="io.github.grecdel.pulsecode.MainActivity"')
s=s.replace('android:label="Pulse Code"', 'android:label="Pulse École · Test"')
Path('AndroidManifest.xml').write_text(s)
PY
# La JVM réduite ne propose pas ct.sym pour --release 8. Utiliser les stubs Android.
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 \
  -bootclasspath "$sdk" -d classes android/src/io/github/grecdel/pulsecode/*.java
java -m jdk.jartool/sun.tools.jar.Main cf classes.jar -C classes .
"$bt/d8" --min-api 24 --lib "$sdk" --output module/dex classes.jar
"$bt/aapt2" compile --dir res -o resources.zip
"$bt/aapt2" link --proto-format -I "$sdk" --manifest AndroidManifest.xml \
  --min-sdk-version 24 --target-sdk-version 36 --version-code "$(python3 -c 'import json;print(json.load(open("version.json"))["code"])')" \
  --version-name "$(python3 -c 'import json;print(json.load(open("version.json"))["version"])')" -o linked.zip resources.zip
unzip -q linked.zip -d module
mv module/AndroidManifest.xml module/manifest/
python3 -m zipfile -c base.zip module/*
bundle build-bundle --modules=base.zip --output=test.aab
keytool -genkeypair -keystore test.p12 -storetype PKCS12 -storepass pulse-test -alias test \
  -keyalg RSA -keysize 2048 -validity 90 -dname 'CN=Pulse P1.2 SCHOOL TEST ONLY'
sign -keystore test.p12 -storepass pulse-test test.aab test
sign -verify -keystore test.p12 -storepass pulse-test -strict test.aab test
bundle validate --bundle=test.aab
bundle dump manifest --bundle=test.aab > "$out/manifest.xml"
bundle build-apks --bundle=test.aab --output=test.apks --mode=universal --aapt2="$bt/aapt2" \
  --ks=test.p12 --ks-key-alias=test --ks-pass=pass:pulse-test
unzip -q test.apks universal.apk
"$bt/apksigner" verify --verbose --print-certs universal.apk
"$bt/aapt2" dump badging universal.apk > "$out/badging.txt"
python3 android/tools/test_identity.py "$out" version.json
python3 - <<'PY'
import zipfile,pathlib
for f,prefix in [('test.aab','base/'),('universal.apk','')]:
 with zipfile.ZipFile(f) as z:
  for p in pathlib.Path('module/assets/www').rglob('*'):
   if p.is_file() and p.read_bytes()!=z.read(prefix+str(p.relative_to('module'))):raise ValueError(p)
  if z.read(prefix+('dex/' if prefix else '')+'classes.dex')!=pathlib.Path('module/dex/classes.dex').read_bytes():raise ValueError(f)
PY
cp test.aab "$out/pulse-test.aab"
cp universal.apk "$out/pulse-test.apk"
cd "$out"
sha256sum pulse-test.* > SHA256SUMS
