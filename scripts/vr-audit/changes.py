"""Resolve evidence references to the versioned official player, outside the app."""

from collections import Counter
import json
from source import REPORT


def rows(path):
    for line in path.read_text().splitlines():
        if line.strip():
            yield json.loads(line)


def changes():
    refs = {r["ref"]: r for p in (REPORT / "scenes").glob("*.jsonl") for r in rows(p)}
    issues = list(rows(REPORT / "changes.jsonl"))
    assert len(issues) == len({row["id"] for row in issues}), "Duplicate change"
    output = [
        "# Проверенные изменения",
        "",
        "Отдельная запись описывает одно исправление или одну группу связанных правок с общей причиной. Два вида одной лестницы не считаются двумя физическими объектами. Категории могут пересекаться. В [машинном журнале](changes.jsonl) ключи сцен связаны с [реестром](index.md). У каждой ссылки сохранена версия плеера.",
        "",
    ]
    total = Counter()
    for r in issues:
        assert r["confidence"] in ("A", "B"), r["id"]
        assert r["basis"] and r["action"] and r["verification"], r["id"]
        total.update(set(r["categories"]))
        sources = [f"[{ref}]({refs[ref]['link']})" for ref in r["evidence"]]
        output += [
            f"## {r['id']} · {r['campus']} · {r['building']} · {r['level']} · {r['confidence']}",
            "",
            " · ".join(f"`{key}`" for key in r["objects"]),
            "",
            f"**До.** {r['prior']}",
            "",
            f"**Изменение.** {r['action']}",
            "",
            f"**Основания.** {r['basis']} " + " ".join(sources),
            "",
            f"**Проверка.** {r['verification']}",
            "",
        ]
        if r["limits"]:
            output += [f"**Границы проверки.** {r['limits']}", ""]
    (REPORT / "changes.md").write_text("\n".join(line.rstrip() for line in output))
    print(len(issues), "records", dict(total))


if __name__ == "__main__":
    changes()
