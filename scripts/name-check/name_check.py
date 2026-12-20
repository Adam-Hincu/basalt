#!/usr/bin/env python3
"""
name_check.py: checks whether a product name is already in use.

It looks for the exact name, as a whole word, in each source below. A name
only counts as CLEAN when no source finds it.

Sources that need no API key (all official, public APIs):
  - App Store       iTunes Search API, several storefronts (app names + developer names)
  - Domains         RDAP registries for .com, .app, .co, .io
  - Wikipedia       full-text search for the exact phrase
  - Wiktionary      is it an existing word in any language?
  - GitHub          repos and users/orgs with that exact name (needs the `gh` CLI)

Web search engines (optional, each needs a free API key in an env var):
  - Brave Search    BRAVE_API_KEY             https://brave.com/search/api/
  - Google          GOOGLE_API_KEY + GOOGLE_CSE_ID
                    (Programmable Search Engine set to "search the entire web")
  - Serper          SERPER_API_KEY            https://serper.dev  (Google results)

Usage:
  python3 name_check.py Pipsy Murmle Notlet
  python3 name_check.py -f names.txt
  python3 name_check.py --json Pipsy
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "name-check/1.0 (product name availability checker)"
TIMEOUT = 20
APP_STORE_COUNTRIES = ["us", "gb", "de", "fr", "ca", "au", "jp", "br"]
RDAP = {
    "com": "https://rdap.verisign.com/com/v1/domain/{}.com",
    "app": "https://pubapi.registry.google/rdap/domain/{}.app",
    "co": "https://rdap.registry.co/co/domain/{}.co",
    "io": "https://rdap.identitydigital.services/rdap/domain/{}.io",
}


# ---------------------------------------------------------------- helpers

def http(url, headers=None, data=None, method=None, retries=5):
    """Returns (status, body_text). status is None when the request failed.
    Retries with backoff on rate limits (429), server errors and timeouts."""
    h = {"User-Agent": UA, "Accept": "application/json"}
    h.update(headers or {})
    status, body = None, ""
    for attempt in range(retries):
        req = urllib.request.Request(url, headers=h, data=data, method=method)
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            status, body = e.code, e.read().decode("utf-8", "replace")
            if status != 429 and status < 500:
                return status, body
            wait = e.headers.get("Retry-After")
            delay = float(wait) if wait and wait.isdigit() else 2 ** attempt * 1.5
        except Exception as e:  # network error, timeout
            status, body = None, str(e)
            delay = 2 ** attempt
        time.sleep(min(delay, 30))
    return status, body


def get_json(url, **kw):
    status, body = http(url, **kw)
    if status != 200:
        return status, None
    try:
        return status, json.loads(body)
    except ValueError:
        return status, None


def word_re(name):
    # Whole-word, case-insensitive. "Pipsy" matches "Pipsy app" but not "Pipsylvania".
    return re.compile(r"(?<![a-z0-9])" + re.escape(name.lower()) + r"(?![a-z0-9])")


def contains(name, *texts):
    rx = word_re(name)
    return any(t and rx.search(t.lower()) for t in texts)


class Result:
    def __init__(self, source):
        self.source = source
        self.hits = []      # list of short strings describing exact matches
        self.error = None   # set when the source could not be checked
        self.skipped = None # set when the source is not configured

    def as_dict(self):
        return {"source": self.source, "hits": self.hits,
                "error": self.error, "skipped": self.skipped}


# ---------------------------------------------------------------- checks

def check_app_store(name):
    r = Result("App Store")
    seen = set()
    failures = 0
    for c in APP_STORE_COUNTRIES:
        q = urllib.parse.urlencode({"term": name, "entity": "software",
                                    "limit": 50, "country": c})
        status, data = get_json("https://itunes.apple.com/search?" + q)
        if data is None:
            failures += 1
            continue
        for app in data.get("results", []):
            title = app.get("trackName", "")
            seller = app.get("sellerName", "") or app.get("artistName", "")
            if contains(name, title, seller) and app.get("trackId") not in seen:
                seen.add(app.get("trackId"))
                r.hits.append(f'[{c}] "{title}" by {seller} {app.get("trackViewUrl", "").split("?")[0]}')
        time.sleep(0.3)
    if failures == len(APP_STORE_COUNTRIES):
        r.error = "App Store API unreachable"
    return r


def check_domains(name):
    r = Result("Domains")
    slug = re.sub(r"[^a-z0-9-]", "", name.lower())
    unknown = []
    for tld, tpl in RDAP.items():
        status, _ = http(tpl.format(slug), headers={"Accept": "application/rdap+json"})
        if status == 200:
            r.hits.append(f"{slug}.{tld} is registered")
        elif status != 404:
            unknown.append(f".{tld}")
    if unknown:
        r.error = "could not check " + ", ".join(unknown)
    return r


def check_wikipedia(name):
    r = Result("Wikipedia")
    q = urllib.parse.urlencode({"action": "query", "list": "search", "format": "json",
                                "srsearch": f'"{name}"', "srlimit": 20})
    _, data = get_json("https://en.wikipedia.org/w/api.php?" + q)
    if data is None:
        r.error = "unreachable"
        return r
    for s in data.get("query", {}).get("search", []):
        snippet = re.sub(r"<[^>]+>", "", s.get("snippet", ""))
        if contains(name, s.get("title", ""), snippet):
            r.hits.append(f'"{s["title"]}": …{snippet[:90]}…')
    return r


def check_wiktionary(name):
    r = Result("Wiktionary")
    hits = []
    for variant in {name.lower(), name.capitalize()}:
        q = urllib.parse.urlencode({"action": "query", "titles": variant, "format": "json"})
        _, data = get_json("https://en.wiktionary.org/w/api.php?" + q)
        if data is None:
            r.error = "unreachable"
            return r
        for pid, page in data.get("query", {}).get("pages", {}).items():
            if pid != "-1" and "missing" not in page:
                hits.append(f'"{page["title"]}" is an existing dictionary word '
                            f'(https://en.wiktionary.org/wiki/{urllib.parse.quote(page["title"])})')
    r.hits = sorted(set(hits))
    return r


def check_github(name):
    r = Result("GitHub")
    if not shutil.which("gh"):
        r.skipped = "gh CLI not installed"
        return r

    def gh(path, q):
        p = subprocess.run(["gh", "api", "-X", "GET", path, "-f", f"q={q}", "-f", "per_page=30"],
                           capture_output=True, text=True, timeout=TIMEOUT)
        if p.returncode != 0:
            return None
        return json.loads(p.stdout)

    repos = gh("search/repositories", f"{name} in:name")
    users = gh("search/users", f"{name} in:login")
    if repos is None and users is None:
        r.error = "GitHub search refused (not logged in or rate limited)"
        return r
    for it in (repos or {}).get("items", []):
        if it["name"].lower() == name.lower() or contains(name, it["name"].replace("-", " ").replace("_", " ")):
            r.hits.append(f'repo {it["full_name"]} ★{it["stargazers_count"]}')
    for it in (users or {}).get("items", []):
        if it["login"].lower() == name.lower():
            r.hits.append(f'account github.com/{it["login"]}')
    return r


def check_brave(name):
    r = Result("Brave Search")
    key = os.environ.get("BRAVE_API_KEY")
    if not key:
        r.skipped = "set BRAVE_API_KEY to enable"
        return r
    q = urllib.parse.urlencode({"q": f'"{name}"', "count": 20})
    status, data = get_json("https://api.search.brave.com/res/v1/web/search?" + q,
                            headers={"X-Subscription-Token": key})
    if data is None:
        r.error = f"HTTP {status}"
        return r
    for it in data.get("web", {}).get("results", []):
        if contains(name, it.get("title"), it.get("description"), it.get("url")):
            r.hits.append(f'{it.get("title", "")[:70]} | {it.get("url")}')
    return r


def check_google(name):
    r = Result("Google")
    key, cx = os.environ.get("GOOGLE_API_KEY"), os.environ.get("GOOGLE_CSE_ID")
    if not (key and cx):
        r.skipped = "set GOOGLE_API_KEY and GOOGLE_CSE_ID to enable"
        return r
    q = urllib.parse.urlencode({"key": key, "cx": cx, "q": f'"{name}"', "num": 10})
    status, data = get_json("https://www.googleapis.com/customsearch/v1?" + q)
    if data is None:
        r.error = f"HTTP {status}"
        return r
    for it in data.get("items", []):
        if contains(name, it.get("title"), it.get("snippet"), it.get("link")):
            r.hits.append(f'{it.get("title", "")[:70]} | {it.get("link")}')
    return r


def check_serper(name):
    r = Result("Serper (Google)")
    key = os.environ.get("SERPER_API_KEY")
    if not key:
        r.skipped = "set SERPER_API_KEY to enable"
        return r
    body = json.dumps({"q": f'"{name}"', "num": 20}).encode()
    status, text = http("https://google.serper.dev/search", data=body, method="POST",
                        headers={"X-API-KEY": key, "Content-Type": "application/json"})
    if status != 200:
        r.error = f"HTTP {status}"
        return r
    for it in json.loads(text).get("organic", []):
        if contains(name, it.get("title"), it.get("snippet"), it.get("link")):
            r.hits.append(f'{it.get("title", "")[:70]} | {it.get("link")}')
    return r


CHECKS = [check_app_store, check_domains, check_wikipedia, check_wiktionary,
          check_github, check_brave, check_google, check_serper]


# ---------------------------------------------------------------- main

def run(name):
    results = [c(name) for c in CHECKS]
    # A registered domain alone (often parked) doesn't make search results,
    # so it is reported but only counts as a warning.
    taken = any(r.hits for r in results if r.source != "Domains")
    domains = any(r.hits for r in results if r.source == "Domains")
    incomplete = [r.source for r in results if r.error]
    if taken:
        verdict = "TAKEN"
    elif domains:
        verdict = "CLEAN IN SEARCH, but a domain is registered"
    elif incomplete:
        verdict = "CLEAN SO FAR (some sources failed)"
    else:
        verdict = "CLEAN"
    return {"name": name, "verdict": verdict, "results": [r.as_dict() for r in results]}


def print_report(rep):
    mark = "✗" if rep["verdict"] == "TAKEN" else ("~" if "domain" in rep["verdict"] else "✓")
    print(f"\n{mark} {rep['name']}: {rep['verdict']}")
    for r in rep["results"]:
        if r["skipped"]:
            print(f"   · {r['source']:<16} skipped ({r['skipped']})")
        elif r["error"] and not r["hits"]:
            print(f"   ? {r['source']:<16} {r['error']}")
        elif not r["hits"]:
            print(f"   ✓ {r['source']:<16} no exact match")
        else:
            print(f"   ✗ {r['source']:<16} {len(r['hits'])} exact match(es)")
            for h in r["hits"][:5]:
                print(f"        - {h}")
            if r["error"]:
                print(f"        ({r['error']})")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("names", nargs="*")
    ap.add_argument("-f", "--file", help="file with one name per line")
    ap.add_argument("--json", action="store_true", help="print JSON instead of a report")
    a = ap.parse_args()
    names = list(a.names)
    if a.file:
        with open(a.file) as fh:
            names += [l.strip() for l in fh if l.strip() and not l.startswith("#")]
    if not names:
        ap.error("give at least one name")

    reports = [run(n) for n in names]
    if a.json:
        print(json.dumps(reports, indent=2, ensure_ascii=False))
        return
    for rep in reports:
        print_report(rep)
    clean = [r["name"] for r in reports if r["verdict"] != "TAKEN"]
    print("\nClean:", ", ".join(clean) if clean else "none")


if __name__ == "__main__":
    sys.exit(main())
