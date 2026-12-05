# Contributing

Start with the README, agent instructions, decision log and current milestone plan. Include the problem, design, implementation, meaningful validation and remaining limitations in each change. Keep private deployment configuration outside the repository.

Use synthetic fixtures. Schema changes require reviewed TypeORM migrations, not `synchronize`. Define metrics before implementing them and version any changed semantics. Tests must exercise organization isolation, unavailable data and ingestion replay where relevant.

M1 will introduce pinned pnpm workspaces, a lockfile, CI, formatting, types, tests and builds. Until then, use `python3 scripts/check_docs.py` and review documentation diffs. Do not claim application tests passed in a documentation-only repository.
