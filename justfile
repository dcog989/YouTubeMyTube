# --- just conventions ---------------------------------------------------------------
# - One runner per repo: no Makefile; scripts stay in package.json/Cargo.toml; CI calls `just`, never the tool underneath.
# - Same recipe names everywhere; add a recipe instead of typing the raw tool.
# - Stages exist where the project has them; a missing stage is exempt, lint and format never.
# - `install` is the only `sudo` recipe. Optional: dev, run, package, clean, update, release.
# - check mirrors CI, lockfiles included (`cargo test --locked`, `bun install --frozen-lockfile`); jobs may narrow it to `just lint` / `just test`.
# - Forwarding recipes are one body line, never the script body; cross-directory work lives here, not in a `package.json` script that `cd`s away.
# - Recipes hold only unguessable knowledge: flags, ordering, env vars, install prefixes, tool versions; not a `cargo build` alias.
# - POSIX `sh` unless fish is needed; no secrets, no network in `check`, no system mutation outside `install`.
# - No recipe installs or downloads tools: call them from PATH; CI pins and installs them.
# - CI jobs that lack a tool narrow `check`, never add an install step to a recipe.
# - Hooks pass file lists to `*-staged` and argument recipes.
# - Edit this header in `~/Projects/.scaffold/template/justfile.jinja` first, then the repos.
# --- end just conventions -----------------------------------------------------------

import? 'format.just'

#----------------------------------------------------------------------
# Verify the extension: lint, format check, tests, build and workflows.
default: check

#----------------------------------------------------------------------
# Bundle both browser archives into dist/.
build:
    bun run build

#----------------------------------------------------------------------
# Bundle the Chrome archive only.
build-chrome:
    bun run build:chrome

#----------------------------------------------------------------------
# Bundle the Firefox archive only.
build-firefox:
    bun run build:firefox

#----------------------------------------------------------------------
# Print the changelog for a tag (`just changelog v1.2.3`).
changelog at:
    cog changelog --at {{ at }}

#----------------------------------------------------------------------
# Everything CI checks.
check:
    #!/bin/sh
    [ -d node_modules ] || { echo "dependencies are not installed: run 'just init'" >&2; exit 1; }
    just check-release workflows

#----------------------------------------------------------------------
# Lint, format check, conventions, typecheck, tests and build.
check-release: lint format-check conventions typecheck test build

#----------------------------------------------------------------------
# Remove build output and dependencies.
clean:
    bun run clean

#----------------------------------------------------------------------
# Verify a commit message file, as the commit-msg hook passes it.
commit-check file *args:
    cog verify --file {{ file }} {{ args }}

#----------------------------------------------------------------------
# Verify commit messages in a range (`just commits origin/main..HEAD`).
commits range="origin/main..HEAD":
    cog check {{ range }}

#----------------------------------------------------------------------
# Fail if the conventions header, recipe order or dividers differ.
conventions:
    #!/bin/sh
    set -eu
    head -15 justfile | grep -qx '# --- end just conventions -----------------------------------------------------------' || {
        echo "conventions header missing or moved" >&2
        exit 1
    }
    recipes=$(awk '/^[a-z][a-z0-9-]*( |:)/ { sub(/[ :].*/, ""); if ($0 != "default") print }' justfile)
    printf '%s\n' "$recipes" | LC_ALL=C sort -c || {
        echo "justfile recipes are not sorted" >&2
        exit 1
    }
    [ "$(grep -c '^#----------------------------------------------------------------------$' justfile)" -eq "$(awk '/^[a-z][a-z0-9-]*( |:)/ { sub(/[ :].*/, ""); print }' justfile | wc -l)" ] || {
        echo "every recipe needs one divider" >&2
        exit 1
    }

#----------------------------------------------------------------------
# esbuild watch loop.
dev:
    bun run dev

#----------------------------------------------------------------------
# Report which tools the recipes need are missing.
doctor:
    #!/bin/sh
    set -u
    missing=0
    for tool in git cog actionlint zizmor just bun node typos shfmt taplo yamlfmt; do
        if command -v "$tool" >/dev/null 2>&1; then
            printf 'ok      %s\n' "$tool"
        else
            printf 'MISSING %s\n' "$tool"
            missing=1
        fi
    done
    exit "$missing"

#----------------------------------------------------------------------
# Rewrite formatting and lint fixes.
format: format-config
    bun run fix

#----------------------------------------------------------------------
# Fail if anything needs formatting.
format-check: format-config-check
    bunx biome format .

#----------------------------------------------------------------------
# Biome over a file list, as the pre-commit hook passes it.
format-staged *files:
    bunx biome check --write --no-errors-on-unmatched --files-ignore-unknown=true {{ files }}

#----------------------------------------------------------------------
# Install the git hooks.
hooks:
    bun run hooks:install

#----------------------------------------------------------------------
# Regenerate the PNG icons.
icons:
    bun run icons

#----------------------------------------------------------------------
# Install dependencies from bun.lock.
init:
    bun install

#----------------------------------------------------------------------
# Biome lint.
lint:
    typos .
    bunx biome lint .

#----------------------------------------------------------------------
# typos over a file list, as the pre-commit hook passes it (--force-exclude keeps the _typos.toml exclusions).
lint-typos-staged *files:
    typos --force-exclude {{ files }}

#----------------------------------------------------------------------
# Validate the built Firefox extension (downloads web-ext on a cold cache).
lint-webext:
    bun run lint:webext

#----------------------------------------------------------------------
# Bump, commit, tag and push the version from conventional commits.
release:
    cog bump --auto

#----------------------------------------------------------------------
# Open the built Firefox extension in a temporary profile (pair with `just dev` to reload on change).
run: build
    bun run run:firefox

#----------------------------------------------------------------------
# Test suite with the coverage thresholds CI enforces.
test:
    bun run test:coverage

#----------------------------------------------------------------------
# Type-check TypeScript and the build scripts.
typecheck:
    bun run typecheck

#----------------------------------------------------------------------
# Type-check on change.
typecheck-watch:
    bun run typecheck:watch

#----------------------------------------------------------------------
# Refresh dependencies to their latest allowed versions.
update:
    bun run update

#----------------------------------------------------------------------
# Lint workflows with actionlint and zizmor (auditor persona).
workflows:
    actionlint
    zizmor --offline --persona=auditor .github/workflows
