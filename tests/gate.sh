#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for f in js/*.js tests/*.cjs; do node --check "$f"; done
node --test tests/engine.test.cjs
bash tests/native/run.sh
# Each run must produce its own WAVs before the JVM consumes them.
PULSE_TEST_OUTPUT="$(mktemp -d "${PULSE_TEST_OUTPUT:-${TMPDIR:-/tmp}}/pulse.XXXXXXXX")"
export PULSE_TEST_OUTPUT
echo "Preuves locales : $PULSE_TEST_OUTPUT"
node tests/browser.cjs
node tests/resume.cjs
node tests/course.cjs
node tests/focus.cjs
bash tests/native/run.sh "$PULSE_TEST_OUTPUT/pulse-generated.wav"
node tests/native-browser.cjs
bash tests/native/run.sh "$PULSE_TEST_OUTPUT/native-mock-generated.wav"
