#!/bin/zsh
# Double-click on macOS to run the development server on this Mac.
set -euo pipefail
cd -- "${0:A:h}"

# Prefer a normal Node installation. A Codex workspace also has a local
# runtime that can run the native dependencies used by the developer tools.
typeset -a candidates
candidates=(/opt/homebrew/bin/node /usr/local/bin/node
  "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
  "${commands[node]-}")
runtime=""
for candidate in "${candidates[@]}"; do
  if [[ -x "$candidate" ]] && "$candidate" -e 'const [major,minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 13) ? 0 : 1)' ; then
    runtime="$candidate"
    break
  fi
done

if [[ -z "$runtime" || ! -f node_modules/vinext/dist/cli.js ]]; then
  print 'For the full site, install Node.js 22.13 or later and run npm ci in the project folder.'
  print 'For a presentation without setup, open outputs/Bandwise-Demo.html in a browser.'
  exit 1
fi

export PATH="${runtime:h}:$PATH"
if [[ ! -f dist/server/wrangler.json ]]; then
  print 'Preparing the local website…'
  "$runtime" scripts/run-framework.mjs build
fi
print 'Checking the local database…'
"$runtime" scripts/local-db.mjs

print 'Bandwise runs at http://127.0.0.1:5173/ on this Mac.'
print 'Keep this window open while using the site. Press Control-C to stop.'
export BANDWISE_OPEN_BROWSER="${BANDWISE_OPEN_BROWSER:-1}"
exec "$runtime" scripts/run-framework.mjs dev
