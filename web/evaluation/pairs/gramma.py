"""Run with the unpacked Python module of Grammalecte 2.3.0 on PYTHONPATH."""
import json
import sys
import grammalecte

items = [row for row in json.load(sys.stdin) if row['id'].startswith('fr')]
texts = {row['id']: row['input'] for row in items}
assert len(items) == len(texts) == 24
checker = grammalecte.GrammarChecker("fr")
assert checker.gce.version == "2.3.0"
readings = []
for row in items:
    source = row['input']
    alerts, words = checker.getParagraphErrors(source, bSpellSugg=True)
    flags = []
    for kind, issues in [('grammar', alerts), ('spelling', words)]:
        for issue in issues:
            start, end = issue['nStart'], issue['nEnd']
            assert 0 <= start <= end <= len(source)
            candidates = [source[:start]+v+source[end:] for v in issue.get('aSuggestions', [])]
            expected = texts[row['id'].replace('-test', '-control')]
            flags.append(dict(start=start, end=end, kind=kind, restores=expected in candidates))
    readings.append(dict(id=row['id'], flags=flags))
json.dump(readings, sys.stdout)
