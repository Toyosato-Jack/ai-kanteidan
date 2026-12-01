#!/bin/sh
# Concatenate src/*.js into game.js (single ES module)
cd "$(dirname "$0")" && cat src/0*.js > game.js && echo "built game.js"
