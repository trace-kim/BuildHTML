#!/usr/bin/env python3
"""process-3d build, Python entry point.

    python build.py <scene-folder | scene.js> [-o out.html] [other build.mjs flags]

When Node.js is installed this simply runs build.mjs, which checks the scene and prints the view
report. Without Node.js it assembles the page WITHOUT those checks; a scene error then shows up as a
list on the page itself when it is opened in a browser. Standard library only.
"""
import html
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.normpath(os.path.join(HERE, "..", "assets", "engine"))


def read(path):
    with open(path, "r", encoding="utf-8-sig") as handle:
        return handle.read()


def bracket_problem(code):
    """Return (line, message) for the first unbalanced bracket, ignoring strings and comments."""
    pairs = {")": "(", "]": "[", "}": "{"}
    stack, i, line, n = [], 0, 1, len(code)
    while i < n:
        ch = code[i]
        if ch == "\n":
            line += 1
        elif ch == "/" and code[i + 1:i + 2] == "/":
            i = code.find("\n", i)
            if i < 0:
                break
            continue
        elif ch == "/" and code[i + 1:i + 2] == "*":
            end = code.find("*/", i + 2)
            if end < 0:
                return line, "comment opened with /* is never closed"
            line += code.count("\n", i, end)
            i = end + 2
            continue
        elif ch in "\"'`":
            start_line, j = line, i + 1
            while j < n and code[j] != ch:
                if code[j] == "\\":
                    j += 1
                elif code[j] == "\n":
                    if ch != "`":
                        return start_line, "string opened with %s is not closed on its line" % ch
                    line += 1
                j += 1
            if j >= n:
                return start_line, "string opened with %s is never closed" % ch
            i = j + 1
            continue
        elif ch in "([{":
            stack.append((ch, line))
        elif ch in ")]}":
            if not stack or stack[-1][0] != pairs[ch]:
                return line, "unexpected %s" % ch
            stack.pop()
        i += 1
    if stack:
        return stack[-1][1], "%s opened here is never closed" % stack[-1][0]
    return None


def main(argv):
    # Windows consoles often use a legacy code page; never let a message crash the build
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(errors="replace")
        except Exception:
            pass
    node = shutil.which("node")
    if node:
        return subprocess.call([node, os.path.join(HERE, "build.mjs")] + argv)

    src, out_path, i = None, None, 0
    while i < len(argv):
        arg = argv[i]
        if arg in ("-o", "--out"):
            i += 1
            out_path = argv[i] if i < len(argv) else None
        elif arg in ("--ascii",):
            i += 1
        elif arg in ("--check", "--quiet", "--extract"):
            if arg == "--extract":
                print("ERROR: --extract needs Node.js.")
                return 1
        elif src is None:
            src = arg
        i += 1
    if not src:
        print(__doc__)
        return 1
    src = os.path.abspath(src)
    if not os.path.exists(src):
        print("ERROR: scene path not found: " + src)
        return 1
    if os.path.isdir(src):
        files = sorted(os.path.join(src, f) for f in os.listdir(src) if f.lower().endswith(".js"))
        base = re.sub(r"[-_.]scene$", "", os.path.basename(src), flags=re.I) or "walkthrough"
    else:
        files = [src]
        base = re.sub(r"(\.scene)?\.js$", "", os.path.basename(src), flags=re.I)
    if not files:
        print("ERROR: no .js scene files in " + src)
        return 1
    out_path = os.path.abspath(out_path or os.path.join(os.path.dirname(src), base + ".html"))

    print("P3D build (Python fallback) | " + src)
    print("Node.js was not found, so the scene was NOT checked and there is no view report.")
    problems, scene_parts, world_text = 0, [], ""
    for path in files:
        name, code = os.path.basename(path), read(path)
        found = bracket_problem(code)
        if found:
            problems += 1
            print(" E%d  %s line %d - %s" % (problems, name, found[0], found[1]))
        if "P3D.world" in code:
            world_text = code
        safe = re.sub(r"</script", r"<\\/script", code, flags=re.I).replace("<!--", "<\\!--")
        scene_parts.append('<script data-p3d-file="%s">P3D._spec.file=%s;%s\n//# sourceURL=%s\n</script>'
                           % (html.escape(name, quote=True), json.dumps(name), safe, name))
    if problems:
        print("\nRESULT: FAILED - %d bracket/quote problem(s). Fix them and build again." % problems)
        return 1

    title = re.search(r"\btitle\s*:\s*([\"'])(.*?)\1", world_text)
    lang = re.search(r"\blang\s*:\s*[\"'](ko|en)[\"']", world_text)
    engine = "\n".join(read(os.path.join(ENGINE, f)) for f in sorted(os.listdir(ENGINE)) if re.match(r"^\d\d-.*\.js$", f))
    version = re.search(r'P3D\.version\s*=\s*"([^"]+)"', engine)
    fill = {
        "LANG": lang.group(1) if lang else "en",
        "VERSION": version.group(1) if version else "",
        "TITLE": html.escape(title.group(2) if title else "3D walkthrough"),
        "DESCRIPTION": html.escape(title.group(2) if title else ""),
        "OUTLINE": "<p>This 3D walkthrough needs JavaScript.</p>",
        "CSS": read(os.path.join(ENGINE, "p3d.css")),
        "ENGINE": engine,
        "SCENE": "\n".join(scene_parts),
    }
    page = read(os.path.join(ENGINE, "shell.html"))
    for key in ("LANG", "VERSION", "TITLE", "DESCRIPTION", "OUTLINE", "CSS", "ENGINE", "SCENE"):
        page = page.replace("%%" + key + "%%", fill[key])
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(page)
    print("\nRESULT: BUILT WITHOUT CHECKS - wrote %s (%d KB)." % (out_path, len(page.encode("utf-8")) // 1024))
    print("NEXT: open the file in a browser. If the scene has an error the page shows a numbered list instead of")
    print("      the model; fix those and build again. Install Node.js to get the checks and the view report.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
