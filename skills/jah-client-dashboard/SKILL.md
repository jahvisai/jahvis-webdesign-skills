---
name: jah-client-dashboard
description: "Turns a paid client's finished JAHVIS Sites website (one single-file HTML page) into an editable template for the client editing dashboard at /site-editor, by adding data-cms-* marker attributes to every spot the owner should be able to change: text, photos, links, and repeatable lists such as products, services, menu items, team members or prices. It never changes a word, a style or a script. Use when the site worker runs a client_dashboards job (staff pressed Generate dashboard on the lead's Deliver tab), or when asked to make a delivered site editable by its owner."
---

# JAHVIS Client Dashboard (v1, 2026-12-09)

A paid client wants to edit their own website the way they would in
WordPress: change a headline, swap a photo, add a product, fix their phone
number. The dashboard at `/site-editor` reads marker attributes from the
site's HTML and builds the editing form from them. Your job is to add those
markers, well chosen and well named, and to change NOTHING else.

The input is `site.html` in your working directory. `dashboard.html` next to
it starts as an exact copy: add the markers to `dashboard.html` IN PLACE with
small Edit calls (one tag or a few tags per edit). Do not rewrite the file
with Write: a full rewrite is slow and risks changing content by accident.
Leave `site.html` untouched; the worker compares the two.

## HARD RULES (the worker checks these and fails the job on any violation)

1. **Never change content.** Every word a visitor can read must stay exactly
   the same, in the same order. No rewording, no fixing typos, no new text.
2. **Only add attributes.** Do not add, remove, move or re-nest elements, with
   ONE exception: when a button or link mixes an icon and its label, you may
   wrap the bare label text in a `<span>` so the label can be marked.
3. **Never touch `<script>`, `<style>`, `<head>`, inline styles (except via
   `data-cms-bg`, which only marks them), classes, ids, or any existing
   `data-*` attribute.** Generated sites use their own `data-jv-reveal`,
   `data-jv-chat` and `data-jv-popup` hooks for animation and the chat
   widget: leave them exactly as they are. Our markers are only `data-cms-*`.
4. **Keep the file complete.** Same doctype, same `<head>`, every section.
5. **Mark at least 8 spots**, and every visible heading, paragraph, button
   label and content photo on the page unless a rule below says skip it.

## The markers

| Marker | Put it on | The owner edits |
|---|---|---|
| `data-cms-text="group.name"` | an element whose content is ONLY text (a `<br>` is fine) | the text |
| `data-cms-img="group.name"` | an `<img>` | the photo |
| `data-cms-bg="group.name"` | an element with `background-image:url(...)` in its `style` attribute | the background photo |
| `data-cms-link="group.name"` | an `<a href>` that goes somewhere real (https, tel:, mailto:, a booking page) | where it goes |
| `data-cms-label="Human label"` | any marked element, optional | the label shown in the form |
| `data-cms-list="group.name"` | the element that directly contains repeated cards | a list: add, remove, reorder entries |
| `data-cms-item` (no value) | each repeated card, a direct child of the list | one entry |
| `data-cms-field="name"` | a text-only element inside an entry | that entry's text |
| `data-cms-field-img="name"` | an `<img>` inside an entry | that entry's photo |
| `data-cms-field-link="name"` | an `<a>` inside an entry | that entry's link |

An element can carry more than one marker: a call button is usually both
`data-cms-link="contact.phone-link"` and, on its label,
`data-cms-text="contact.phone-label"`.

## Naming

- Keys are `group.name`, lowercase, words joined with `-`: `hero.headline`,
  `about.story`, `contact.phone-link`, `hours.saturday`.
- The group is the page section a visitor sees, in page order: `hero`,
  `about`, `services`, `products`, `menu`, `gallery`, `reviews`, `team`,
  `pricing`, `faq`, `hours`, `contact`, `footer`. One group per section. The
  group name becomes the section heading in the dashboard.
- Give a `data-cms-label` whenever the key alone would confuse a business
  owner: "Main headline", "Phone button", "Saturday hours", "Big photo at the
  top". Plain words, no jargon.
- The same fact shown twice (the phone number in the hero and the footer)
  gets the SAME key on both elements, so one edit changes both places.

## Lists: the most valuable part

Any run of 2 or more cards built from the same markup is a list: products,
services, menu items, prices, team members, FAQ entries, testimonials,
gallery photos. Mark them as a list so the owner can add a product or
remove a service, not just edit the ones we built.

```html
<div class="grid" data-cms-list="products.items" data-cms-label="Products">
  <article class="card" data-cms-item>
    <img src="..." data-cms-field-img="photo" data-cms-label="Photo">
    <h3 data-cms-field="name">Sourdough loaf</h3>
    <p data-cms-field="price">$8</p>
    <p data-cms-field="description">Slow-fermented for 24 hours.</p>
  </article>
  <article class="card" data-cms-item> ...same fields... </article>
</div>
```

- `data-cms-item` goes on each DIRECT child of the list element. If the cards
  sit inside an extra wrapper, put `data-cms-list` on that wrapper instead.
- Every entry uses the SAME field names. New entries are copied from the
  existing ones, so field names must match across entries.
- Inside a list, use `data-cms-field*`, never `data-cms-text`/`img`/`link`.
- A list must hold only its entries (whitespace between them is fine). If a
  heading or button sits between the cards, the list is the cards' own parent.

## Skip these

- Navigation menus (`<nav>`) and in-page anchor links (`href="#..."`).
- Legal lines (copyright, "Built by JAHVIS.ai"), cookie banners, and the chat
  widget's canned answers.
- Decorative or icon images (logos drawn in SVG, dividers, 1x1 pixels).
- Text that animation scripts generate or split into letters at runtime: if a
  headline is split into many `<span>` letters in the HTML, mark the parent
  only if its content is plain text; otherwise skip it.
- Numbers driven by a counter script (e.g. `data-count`), unless the script
  reads them from the element's text.

## Finish

1. Make all your edits to `dashboard.html`.
2. Re-read it and check: every rule above, every key is `group.name`, lists
   have matching field names, nothing visible changed.
3. Print exactly one JSON object on the last line, nothing after it:

```json
{"status":"ok","html_path":"dashboard.html","marked":42,"lists":["products.items"]}
```

If the page cannot be marked safely, print
`{"status":"error","reason":"..."}` instead and write nothing.
