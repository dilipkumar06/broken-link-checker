# broken-link-checker

Lists the broken links on one page. Node 18+, no packages.

```bash
node links.js https://example.com/blog/
```

It checks `<a>` links only, one at a time with a short pause. Some sites refuse automated requests (403 or 429), so open those by hand before calling them broken.
