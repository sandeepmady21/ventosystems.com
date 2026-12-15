# Vento Systems website

The website for Vento Systems, published at ventosystems.com: plain HTML, CSS and one small script, with no build step and no framework.

## Preview locally

From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`. A local server is needed because links and assets use root-relative paths.

## Layout

- `index.html` and one folder per page (`about/`, `india/`, `cyber/` and so on), each with an `index.html`.
- `preview.css` and `preview.js`: the shared styles and script for every page.
- `assets/`: images, product screens, clips and icons.
- `scripts/check_site.py`: checks pages, links, anchors and assets. Run `python3 scripts/check_site.py .` before publishing.

Pushing to `main` publishes the site through GitHub Pages.

## HTTPS on GitHub Pages

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
manages Let's Encrypt issuance, renewal and installation for `ventosystems.com` and
`www.ventosystems.com`. Keep the root `CNAME` and the domain's Pages DNS records in place.
No certificate files or private keys belong in this repository.

The read-only [Pages HTTPS workflow](https://github.com/sandeepmady21/ventosystems.com/actions/workflows/pages-https.yml) checks both
hostnames daily at 03:17 UTC and on demand. It fails on DNS or TLS errors or when a
live certificate has 14 days or less left. Check your GitHub Actions notification
settings for failure alerts. Run `python3 .github/scripts/check_pages_https.py` from
an affected network to check what visitors there receive.

If a check fails, compare the live results with the Pages certificate in the run log.
If Pages reports a newer certificate while visitors still receive an expired one,
contact [GitHub Support](https://support.github.com/contact) with the hostnames,
UTC time and run link. Enforcing HTTPS controls redirects only. GitHub may
[disable scheduled checks after 60 days of repository inactivity](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).
Re-enable the workflow in Actions if needed. Pages renewal operates independently.
