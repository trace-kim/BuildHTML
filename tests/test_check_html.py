import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "skills/explain-html/scripts/check_html.py"
SPEC = importlib.util.spec_from_file_location("check_html", SCRIPT)
checker = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(checker)


def document(body="", lang="en", css=""):
    return (f'<!doctype html><html lang="{lang}"><head><meta charset="UTF-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<title>Technical explanation</title><style>{css}</style></head>'
            f'<body><main><h1>Explanation</h1>{body}</main></body></html>')


class CheckHtmlTests(unittest.TestCase):
    def codes(self, html, allow_network=False):
        return {issue["code"] for issue in checker.check_text(html, allow_network)}

    def test_valid_bilingual_with_citations_and_svg_fragments(self):
        html = document('<h2 id="캐시">캐시 무효화</h2><p>조건을 먼저 확인한다.</p>'
                        '<a href="#%EC%BA%90%EC%8B%9C">이동</a>'
                        '<a href="https://example.com/reference">Source</a>'
                        '<svg><defs><marker id="arrow"/></defs>'
                        '<path style="marker-end:url(#arrow)"/></svg>'
                        '<img src="data:image/png;base64,AAAA" alt="">', lang="ko-KR")
        self.assertEqual([], checker.check_text(html))
        self.assertEqual([], checker.check_text(document('<p>English text.</p>')))

    def test_duplicate_and_broken_ids(self):
        html = document('<p id="a">A</p><svg id="a"></svg><a href="#gone">Link</a>')
        self.assertEqual({"duplicate-id", "broken-fragment"}, self.codes(html))

    def test_dependencies_are_not_citations(self):
        html = document('<script src="https://cdn.example.com/x.js"></script>'
                        '<img src="diagram.png" alt="Diagram">'
                        '<a href="https://example.com">Citation</a>')
        self.assertEqual({"network-dependency", "nonembedded-dependency"}, self.codes(html))
        issues = checker.check_text(html, allow_network=True)
        self.assertEqual("warning", next(i["severity"] for i in issues if i["code"] == "network-dependency"))
        self.assertEqual("error", next(i["severity"] for i in issues if i["code"] == "nonembedded-dependency"))

    def test_resource_links_are_distinct_from_metadata_links(self):
        html = document().replace("</head>",
            '<link rel="canonical" href="https://example.com/document">'
            '<link rel="stylesheet" href="https://example.com/theme.css"></head>')
        issues = checker.check_text(html)
        self.assertEqual(1, len(issues))
        self.assertEqual("network-dependency", issues[0]["code"])

    def test_css_imports_fonts_images_and_comments(self):
        css = ('/* url(ignored.png) */ @import "theme.css";'
               '@import url(https://example.com/theme.css);'
               '@font-face {src:url("font.woff2")} '
               'body {background:url(data:image/png;base64,AAAA)}')
        issues = checker.check_text(document(css=css))
        self.assertEqual(3, len(issues))
        self.assertEqual({"network-dependency", "nonembedded-dependency"}, {i["code"] for i in issues})

    def test_srcset_with_embedded_data_and_network_candidate(self):
        html = document('<img alt="Plot" srcset="data:image/png;base64,AAAA 1x, '
                        'https://example.com/image.png 2x">')
        issues = checker.check_text(html)
        self.assertEqual(1, len(issues))
        self.assertEqual("network-dependency", issues[0]["code"])

    def test_required_structure_and_accessible_names(self):
        html = '<html><body><img src="data:image/png;base64,AAAA"><iframe srcdoc="Hi"></iframe></body></html>'
        self.assertEqual({"language", "charset", "viewport", "title", "missing-main", "missing-h1",
                          "missing-alt", "missing-iframe-title"}, self.codes(html))

    def test_invalid_utf8_fails_without_crashing(self):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "bad.html"
            file.write_bytes(b"\xff\xfe<html>")
            result = checker.check_file(file)
            self.assertFalse(result["passed"])
            self.assertEqual("read-error", result["issues"][0]["code"])

    def test_svg_title_does_not_replace_document_title(self):
        html = document('<svg><title>Diagram title</title></svg>')
        html = html.replace('<title>Technical explanation</title>', '<title></title>')
        self.assertIn("title", self.codes(html))

    def test_malformed_resource_does_not_stop_other_checks(self):
        html = document('<img alt="Diagram" src="http://["><a href="#missing">Link</a>')
        self.assertEqual({"invalid-resource-url", "broken-fragment"}, self.codes(html))

    def test_cli_json_exit_codes(self):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "설명.html"
            file.write_text(document("<p>자연스러운 한국어 설명.</p>", lang="ko"), encoding="utf-8")
            process = subprocess.run([sys.executable, str(SCRIPT), str(file), "--json"],
                                     capture_output=True, text=True, encoding="utf-8")
            self.assertEqual(0, process.returncode)
            self.assertTrue(json.loads(process.stdout)["results"][0]["passed"])
            file.write_text(document('<a href="#missing">Broken</a>'), encoding="utf-8")
            process = subprocess.run([sys.executable, str(SCRIPT), str(file), "--json"],
                                     capture_output=True, text=True, encoding="utf-8")
            self.assertEqual(1, process.returncode)
            self.assertFalse(json.loads(process.stdout)["results"][0]["passed"])


if __name__ == "__main__":
    unittest.main()
