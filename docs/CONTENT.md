# Adding content

All content lives in `frontend/content/`. After any change, run `frontend/build.sh`.

## New service page
Add a `dict(...)` to `services_more.py` (copy an existing entry): slug, name, Hindi name, category, ads status, official portal, summary, documents, steps, FAQs, and the Hindi block. Both English and Hindi pages are generated.

## New guide (article)
Add a `dict(...)` to an `articles_*.py` file with:
- `slug`, `cat`, `date`, `svc` (the related service slug), `title`, `desc`, `short` (cover text)
- `hl`: 3–5 key highlights
- `body`: HTML using `<h2>`, `<p>`, `<ul>`, `<ol>` (shown as step cards), and boxes `<div class="tip">`, `<div class="warn">`, `<div class="ex">`
- `faqs`: list of (question, answer)

Rules: check every fee, date and rule against the official source; don't copy text from other websites; no fake reviews or numbers.

## New scheme
Add a row to `SCH` in `schemes_data.py`: name, category, tags, min age, max age, benefit, description, official URL, related service slug (or None).
