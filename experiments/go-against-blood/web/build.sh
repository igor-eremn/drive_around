#!/bin/sh
# Compiles both versions for the browser. Blood needs wasm-ld: brew install lld
set -e
cd "$(dirname "$0")"
(cd ../go && GOOS=js GOARCH=wasm go build -ldflags='-s -w' -o ../web/go.wasm .)
cp "$(go env GOROOT)/lib/wasm/wasm_exec.js" .
(cd ../blood && blood build --release --target wasm32-unknown-unknown --emit cdylib -o ../web/blood.wasm)
for f in go blood; do echo "$f.wasm $(wc -c < $f.wasm) bytes, $(gzip -9c $f.wasm | wc -c) compressed"; done
cp go.wasm blood.wasm wasm_exec.js ../../../frontend/src/languages/drivers/ # for the language city in the app
