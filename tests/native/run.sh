#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$ROOT"
# Le module compilateur peut être disponible même si le lanceur javac manque.
if command -v javac >/dev/null; then COMPILER=(javac); else COMPILER=(java -m jdk.compiler/com.sun.tools.javac.Main); fi
"${COMPILER[@]}" -d "$TMP" android/src/io/github/grecdel/pulsecode/{NativePolicy,WavExport}.java tests/native/NativePolicyTest.java
java -cp "$TMP" io.github.grecdel.pulsecode.NativePolicyTest "$@"
