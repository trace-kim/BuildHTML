#!/usr/bin/env python3
"""Static checks for a standalone explanatory HTML file (Python 3.9+).

This is a focused lint check, not an HTML validator, browser, accessibility audit,
or JavaScript/network analyzer. It never executes HTML or fetches dependencies.
"""

import argparse
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


def srcset_urls(value):
    """Read candidate URLs without splitting commas inside data URLs."""
    pos = 0
    while pos < len(value):
        while pos < len(value) and (value[pos].isspace() or value[pos] == ","):
            pos += 1
        start = pos
        while pos < len(value) and not value[pos].isspace():
            pos += 1
        candidate = value[start:pos]
        if not candidate:
            break
        yield candidate.rstrip(",")
        if candidate.endswith(","):
            continue
        depth = 0
        while pos < len(value):
            char = value[pos]
            pos += 1
            if char == "(":
                depth += 1
            elif char == ")":
                depth = max(0, depth - 1)
            elif char == "," and depth == 0:
                break


class DocumentCheck(HTMLParser):
    def __init__(self, allow_network=False):
        super().__init__(convert_charrefs=True)
        self.allow_network = allow_network
        self.issues = []
        self.ids = set()
        self.fragments = []
        self.present = set()
        self.lang = None
        self.charset = False
        self.viewport = False
        self.title_parts = []
        self.in_title = False
        self.in_head = False
        self.svg_depth = 0
        self.in_style = False
        self.style_parts = []
        self.style_line = 1

    def issue(self, code, message, line=None, severity="error"):
        self.issues.append({"severity": severity, "code": code,
                            "line": line, "message": message})

    def dependency(self, value, context, line):
        value = value.strip()
        if value.startswith("#"):
            if len(value) > 1:
                self.fragments.append((unquote(value[1:]), line, context))
            return
        if value.lower().startswith("data:"):
            return
        try:
            scheme = urlsplit(value).scheme.lower()
        except ValueError:
            self.issue("invalid-resource-url", f"{context} has a malformed URL: {value!r}", line)
            return
        network = value.startswith("//") or scheme in {
            "http", "https", "ftp", "ws", "wss"}
        self.issue("network-dependency" if network else "nonembedded-dependency",
                   f"{context} needs a nonembedded resource: {value!r}", line,
                   "warning" if network and self.allow_network else "error")

    def css(self, value, line):
        # Preserve line positions while ignoring comments. This intentionally
        # covers conventional CSS, not every possible escaped CSS token.
        value = re.sub(r"/\*.*?\*/", lambda m: "\n" * m[0].count("\n"),
                       value, flags=re.S)
        for match in re.finditer(r"url\(\s*(?:\"([^\"]*)\"|'([^']*)'|([^)]*))\s*\)",
                                 value, flags=re.I):
            resource = next(group for group in match.groups() if group is not None)
            self.dependency(resource, "CSS url()", line + value[:match.start()].count("\n"))
        for match in re.finditer(r"@import\s+(?:\"([^\"]*)\"|'([^']*)')", value, flags=re.I):
            resource = next(group for group in match.groups() if group is not None)
            self.dependency(resource, "CSS @import", line + value[:match.start()].count("\n"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        line = self.getpos()[0]
        self.present.add(tag)
        if tag == "head":
            self.in_head = True
        if tag == "svg":
            self.svg_depth += 1
        if "id" in attrs:
            identifier = attrs["id"] or ""
            if not identifier:
                self.issue("empty-id", "An id attribute is empty.", line)
            elif identifier in self.ids:
                self.issue("duplicate-id", f"Duplicate id: {identifier!r}", line)
            self.ids.add(identifier)
        if tag == "html":
            self.lang = attrs.get("lang", "")
        if tag == "meta":
            encoding = attrs.get("charset", "") or ""
            if encoding.lower().replace("-", "") == "utf8":
                self.charset = True
            if (attrs.get("http-equiv", "") or "").lower() == "content-type":
                if re.search(r"charset\s*=\s*utf-?8", attrs.get("content", "") or "", re.I):
                    self.charset = True
            if (attrs.get("name", "") or "").lower() == "viewport":
                self.viewport = bool((attrs.get("content", "") or "").strip())
        if tag == "title" and self.in_head and self.svg_depth == 0:
            self.in_title = True
        if tag == "style":
            self.in_style = True
            self.style_parts = []
            self.style_line = line
        if tag == "img" and "alt" not in attrs:
            self.issue("missing-alt", "An img needs alt text (empty alt is valid for decoration).", line)
        if tag == "input" and (attrs.get("type", "") or "").lower() == "image" and "alt" not in attrs:
            self.issue("missing-alt", "An image input needs alt text.", line)
        if tag == "iframe" and not (attrs.get("title", "") or "").strip():
            self.issue("missing-iframe-title", "An iframe needs a descriptive title.", line)
        if "style" in attrs:
            self.css(attrs["style"] or "", line)
        if "src" in attrs:
            self.dependency(attrs["src"] or "", f"<{tag}> src", line)
        if "poster" in attrs:
            self.dependency(attrs["poster"] or "", f"<{tag}> poster", line)
        if "srcset" in attrs:
            for resource in srcset_urls(attrs["srcset"] or ""):
                self.dependency(resource, f"<{tag}> srcset", line)
        if tag == "object" and "data" in attrs:
            self.dependency(attrs["data"] or "", "<object> data", line)
        for attr in ("href", "xlink:href"):
            if attr not in attrs:
                continue
            value = attrs[attr] or ""
            if value.startswith("#") and len(value) > 1:
                self.fragments.append((unquote(value[1:]), line, f"<{tag}> {attr}"))
            elif tag == "link":
                rels = set((attrs.get("rel", "") or "").lower().split())
                resource_rels = {"stylesheet", "icon", "preload", "modulepreload", "prefetch",
                                 "manifest", "apple-touch-icon", "mask-icon", "preconnect",
                                 "dns-prefetch"}
                if rels & resource_rels:
                    self.dependency(value, f"<link> {attr}", line)
            elif tag not in {"a", "area", "base"}:
                self.dependency(value, f"<{tag}> {attr}", line)
        if tag == "base" and "href" in attrs:
            self.issue("base-url", "A base href changes local fragment and resource resolution.", line)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag == "head":
            self.in_head = False
        if tag == "svg":
            self.svg_depth = max(0, self.svg_depth - 1)
        if tag == "title":
            self.in_title = False
        if tag == "style" and self.in_style:
            self.css("".join(self.style_parts), self.style_line)
            self.in_style = False

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)
        if self.in_style:
            self.style_parts.append(data)

    def finish(self):
        if self.in_style:
            self.css("".join(self.style_parts), self.style_line)
        if not self.lang or self.lang.lower().split("-")[0] not in {"en", "ko"}:
            self.issue("language", "Set html lang to en or ko (a regional subtag is allowed).")
        if not self.charset:
            self.issue("charset", "Declare UTF-8 in a meta charset element.")
        if not self.viewport:
            self.issue("viewport", "Include a nonempty viewport meta element.")
        if not "".join(self.title_parts).strip():
            self.issue("title", "Include a nonempty document title.")
        for tag in ("main", "h1"):
            if tag not in self.present:
                self.issue(f"missing-{tag}", f"Include a <{tag}> element.")
        for fragment, line, context in self.fragments:
            if fragment not in self.ids:
                self.issue("broken-fragment", f"{context} points to missing id: {fragment!r}", line)
        return self.issues


def check_text(text, allow_network=False):
    parser = DocumentCheck(allow_network)
    if "\ufffd" in text:
        parser.issue("replacement-character", "Found Unicode replacement characters; check text encoding.")
    try:
        parser.feed(text)
        parser.close()
    except (ValueError, AssertionError) as exc:
        parser.issue("parse-error", f"HTML parser could not read the document: {exc}")
    return parser.finish()


def check_file(path, allow_network=False):
    try:
        source = Path(path).read_text(encoding="utf-8-sig")
    except (OSError, UnicodeError) as exc:
        issues = [{"severity": "error", "code": "read-error", "line": None,
                   "message": f"Cannot read as UTF-8: {exc}"}]
    else:
        issues = check_text(source, allow_network)
    return {"file": str(path), "passed": not any(i["severity"] == "error" for i in issues),
            "issues": issues}


LIMITS = ("Static checks only. Inspect browser layout, keyboard access, contrast, print output, "
          "JavaScript behavior, dynamic network requests, and technical accuracy separately.")


def main(argv=None):
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument("files", nargs="+", help="HTML files to inspect")
    arguments.add_argument("--allow-network", action="store_true",
                           help="Report explicit network dependencies as warnings; local dependencies still fail")
    arguments.add_argument("--json", action="store_true", help="Emit one JSON object")
    args = arguments.parse_args(argv)
    results = [check_file(path, args.allow_network) for path in args.files]
    if args.json:
        print(json.dumps({"results": results, "limitations": LIMITS}, ensure_ascii=True, indent=2))
    else:
        for result in results:
            print(f"{'PASS' if result['passed'] else 'FAIL'}: {result['file']}")
            for issue in result["issues"]:
                location = f" line {issue['line']}" if issue["line"] else ""
                print(f"  {issue['severity'].upper()} {issue['code']}{location}: {issue['message']}")
        print(LIMITS)
    return 0 if all(result["passed"] for result in results) else 1


if __name__ == "__main__":
    sys.exit(main())
