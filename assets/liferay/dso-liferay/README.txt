# Dubai Silicon Oasis · the website as Liferay fragments

Prepared by FastForward Global from the website at https://dso.fastforward.global/
Overview with live examples: https://dso.fastforward.global/components/

## The three fragment sets

    dso26-layout/        3 fragments   base (shared styles + the script), header, footer: for the master page
    dso26-home/          17 fragments  the home page, one fragment per section, in page order
    dso26-components/    43 fragments  the component library the inner pages are built from

Each fragment folder holds fragment.json, index.html, index.css, index.js and configuration.json.
dso-fragments.zip contains only these three folders and is the file to import (Design > Fragments > Import).

Every folder name starts with "dso26-". In Liferay the folder name is the key of a fragment and of a set, so the
import cannot collide with a fragment that already exists on the instance (for example an existing "Header").

## How the site is cut

- HTML: one fragment per page section. The root element of every fragment carries the class "dso".
- CSS: every fragment has its own index.css with the rules for its markup. Rules that many fragments share
  (tokens, reset scoped to .dso, layout, buttons, headings, motion states, keyframes) are in the base fragment
  dso26-base. Where a shared rule has to come after a fragment's own rules to win, it is repeated in that fragment.
- JavaScript: the site has one script. It is in dso26-base/index.js, loads the fonts, GSAP, ScrollTrigger and Lenis
  itself, and then starts. It does not start in the page editor (layoutMode "edit"); there everything is shown
  statically. The other fragments have an empty index.js.
- Editable content: texts, pictures and plain links carry data-lfr-editable-id / data-lfr-editable-type.
- Options: background, spacing and column count are fields in configuration.json, read with [#if] in the root tag.

Order on a page: dso26-base first (master page), then dso26-header, the content fragments, dso26-footer.
The home page in order: hero, planner, logos, statement-stats, home-for-tech, news, business-rail, industries, why-dso, business-and-life, initiatives-bento, imagine, facilities, trusted, enquire, faq, final.

## The shared part as tags instead of the base fragment

If you prefer to reference files rather than keep the shared styles and the script inside a fragment, leave
dso26-base out and add these tags to the HTML of the first fragment of the page (or to the theme). They are also
in global/tags.html. Only the shared rules are in dso-base.css (29 KB); every fragment keeps its own CSS.

<!-- Dubai Silicon Oasis: shared styles. Every fragment brings its own CSS on top of these. -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap">
<link rel="stylesheet" href="https://dso.fastforward.global/assets/liferay/dso-liferay/global/dso-base.css">

<!-- Dubai Silicon Oasis: the script of the site and the three libraries it needs, in this order. -->
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script defer src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<script defer src="https://unpkg.com/lenis@1.1.18/dist/lenis.min.js"></script>
<script defer src="https://dso.fastforward.global/assets/liferay/dso-liferay/global/dso-liferay.js"></script>

The two files on https://dso.fastforward.global/ are served from our prototype host. For production, upload dso-base.css and
dso-liferay.js to the instance and replace those two paths.

## What was tested (29 Nov 2026)

- 61 fragments, 2,485 elements, 47 style properties each plus ::before and ::after, at 478, 1024 and 1625 px width: no difference between a fragment with the whole stylesheet and the same fragment with the base styles and its own CSS.
- The home page put together from the 19 fragment files (base, header, 17 sections, footer) inside foreign wrapper elements: the script starts, and 16 of 18 blocks have exactly the height they have on the live page. Two differ by 5 px, because the section tones are not active there.
- The same page with the shared part loaded through the link and script tags instead of the base fragment gives the same result.
- Folder layout, fragment.json, configuration.json and the [#if] syntax were checked against the source of Liferay’s importer (FragmentsImporterImpl) and against the fragments Liferay ships.
- Not tested: an import into a Liferay instance, the page editor, and FreeMarker rendering on the server.

## Points we would like you to check

- Does dso-fragments.zip import as it is? Do any fragments arrive as drafts with a validation message?
- Is the base fragment in the master page the right place for the shared styles and the script, or do you prefer
  a CSS and a JS client extension? global/dso-liferay.css and global/dso-liferay.js are the same content as two files.
- The script loads three libraries from public CDNs. Does the content security policy of the instance allow that?
- Repeating items (cards, list rows, gallery pictures) are fixed slots. Child fragments in a drop zone, or a
  Collection Display?
- Links that wrap a whole card are not editable links (an editable cannot contain other editables). They need a
  URL field or a link mapping.
- The script initialises once per page load. With SPA navigation it needs an init(root) entry point.
- On the live site the page background changes tone from section to section (selectors on main > section).
  Inside fragment wrappers they do not match; the sections then keep their own backgrounds.
- Forms validate in the browser and show a thank-you state. They have no backend.
- Pictures and films are referenced by absolute URL on https://dso.fastforward.global/ and would move to Documents and Media.
