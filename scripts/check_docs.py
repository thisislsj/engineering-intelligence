"""Check repository Markdown file targets without fetching external links."""
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

root = Path(__file__).resolve().parents[1]
errors = []
files = sorted(root.glob('*.md')) + sorted((root / 'docs').rglob('*.md'))
checked = 0
for source in files:
    # The user-supplied archive is verbatim, not maintained Markdown.
    if source == root / 'docs/reference/original-specification.md':
        continue
    content = re.sub(r'```.*?```', '', source.read_text(), flags=re.S)
    for match in re.finditer(r'\[[^\]]*\]\(([^\s)]+)\)', content):
        target = match.group(1).strip('<>')
        parsed = urlsplit(target)
        if parsed.scheme or not parsed.path:
            continue
        checked += 1
        resolved = (source.parent / unquote(parsed.path)).resolve()
        if not resolved.is_relative_to(root) or not resolved.exists():
            errors.append(f'{source.relative_to(root)}: missing/outside target {target}')
if errors:
    print('\n'.join(errors), file=sys.stderr)
    sys.exit(1)
print(f'Checked {checked} local file links in {len(files) - 1} maintained Markdown files.')
