# bekdaulet.github.io

Personal academic website of Bekdaulet Shukirgaliyev. Static HTML, CSS, and JavaScript, hosted on GitHub Pages. No build step.

## Files

| File | What it is |
|------|------------|
| `index.html` | English page (https://bekdaulet.github.io/) |
| `kk/index.html` | Kazakh page (https://bekdaulet.github.io/kk/) |
| `ru/index.html` | Russian page (https://bekdaulet.github.io/ru/) |
| `style.css` | Shared styles, colors, fonts, layout |
| `site.js` | Shared navigation, NGC 2516 viewer, model grid, figure controls and video list |
| `assets/studio.jpg` | Portrait in the introduction, expanded view, and social preview |
| `assets/photo.jpg` | Original portrait |
| `assets/ngc2516/` | Original simulation films and lossless stills for the homepage viewer |
| `assets/figures/` | Published figures, rendered from the journal PDFs |
| `assets/monogram.svg` | Favicon |
| `assets/Shukirgaliyev_CV.pdf` | CV linked from the "Download CV" button |
| `robots.txt`, `sitemap.xml` | Search engine hints; `publish.sh` updates the sitemap dates |
| `publish.sh` | Commit and push everything, then wait for the GitHub Pages build |
| `physo/` | Unadvertised physics lessons for teaching (Kazakh). Not linked from the main pages, not in the sitemap, noindex on every page. |
| `physo/lessons/`, `physo/slides/`, `physo/problems/`, `physo/materials/`, `physo/content.md` | Mirrored by `publish.sh` from `~/Documents/personal/teaching/physics_8grade_kz/web/` |
| `physo/build.py` | Rebuilds `physo/index.html`: lessons, slides and problem sets from the folders, videos/books/extra links from `content.md`. Run by `publish.sh` |

## Editing text

Each page is one HTML file with the same section order. Search for the section id, then edit the text between the tags:

| Section | Look for |
|---------|----------|
| Name, tagline, intro paragraph | `<section class="hero">` |
| Research topics and collaborative figures | `<section id="research">` |
| Publications list | `<section id="publications">`, one `<li>` per paper |
| Positions, education, awards | `<section id="experience">`, one `<li>` per row |
| Teaching | `<section id="teaching">`, one article per university |
| Media appearances (video cards) | `<section id="media">`, one `<a class="video">` per video |
| Address, emails, profiles, social media | `<section id="contact">` |

## Research visuals

### NGC 2516

The featured film is `assets/ngc2516/ngc2516_bestfit_dual_panel.mp4` (1080p). Screens up to 720 CSS pixels wide get `ngc2516_bestfit_short.mp4` (720p). Both files are unmodified. The video loads on request. The stills come from the 1920 × 1080 master at 12 fps, with frame numbers starting at zero.

- `poster.png` shows the central 960 × 680 pixels of the first frame’s left panel. `film.webp` is the full first frame.
- `epochs/{age}.webp` uses frames 0, 6, 12, 24, 36, 48, 60, and 75 for ages 0, 10, 20, 40, 60, 80, 100, and 125 Myr. Each 1920 × 820 crop starts at (0, 130). The viewer switches between the left and right halves of the same image. Field widths in `site.js` come from the film annotations and refer to the original field. No positions are interpolated.
- `field-*.webp` and `selected-*.webp` use frames 150 and 204. The 960 × 820 model and Gaia DR3 crops start at (0, 130) and (960, 130). Counts refer to the full catalog selections shown in the film. The slider compares projected distributions. The PeTar comparison is separate from the φ-GRAPE evolution sequence.

### Cluster survival

The chart uses all 21 entries from Table 1 of [Shukirgaliyev et al. (2018), ApJ 863, 171](https://doi.org/10.3847/1538-4357/aad3bf). This is a separate set of simulations. Entries in `site.js` are keyed by birth mass in solar masses. Each row gives the global star formation efficiency in percent, then the bound fraction at 30 Myr in percent and dissolution time in Gyr. Each quantity has its own run count and, where reported, a standard deviation. Only completed runs count for dissolution time. The chart displays only published combinations.

### Collaborative figures

The gallery uses complete figures from the following Astronomy & Astrophysics articles, published by EDP Sciences under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The plots were rendered to PNG from the PDFs, with surrounding page text excluded. The data, axes, legends, and colours are unchanged. The site supplies its own localized summaries.

| Image | Source and credit |
|-------|-------------------|
| `weis-2025-8.png`, `weis-2025-11.png` | Figures 8 and 11 of [Weis et al., Dynamical model of Praesepe and its tidal tails](https://doi.org/10.1051/0004-6361/202451650), A&A 703, A47. © The Authors 2025 |
| `assilkhan-2026-3.png` | Figure 3 of [Assilkhan et al., Centrally concentrated star formation in young clusters](https://doi.org/10.1051/0004-6361/202556268), A&A 705, A79. © The Authors 2026 |
| `ishchenko-2025-3.png` | Figure 3 of [Ishchenko et al., Dynamical evolution of the open clusters with different star formation efficiencies and orbital parameters](https://doi.org/10.1051/0004-6361/202452336), A&A 694, A33. © The Authors 2025 |

To add a figure, copy a hidden `<figure>` in each homepage. Update the image and full-size link, dimensions, description, citation, and licence. The viewer uses the description from the image's `alt` attribute.

To add a publication, copy an existing `<li>...</li>` block inside `<ol class="pubs">` and change the title, DOI link, authors, journal, and year. Put the year in the separate `pub-year` span.

To add a video, copy one `<a class="video" ...>...</a>` block inside `<div class="videos" id="videos">` and change the two places that contain the YouTube video ID (the link and the thumbnail), the title, the channel, and the year. The first nine cards are visible by default; cards with `class="video more" hidden` appear after "Show all". Put new videos at the top and move the ninth card into the hidden group by adding `more" hidden` to its class. Update the number in the "Show all" button text if you like.

The three language pages are independent. A change made in `index.html` must be repeated in `kk/index.html` and `ru/index.html` if it should appear in all languages.

## Physics lessons (/physo)

Cowork writes lessons as HTML into the `web/` folder of the teaching directory,
slide decks into `web/slides/`, problem-set PDFs into `web/problems/`, and
keeps videos, problem books and extra links in `web/content.md` (rules in that
folder's README). Running `./publish.sh` mirrors all of it into `physo/`,
regenerates the hub page, and pushes. Nothing else to do.
The section lives at https://bekdaulet.github.io/physo/ and is deliberately
not linked from the main site.

## Replacing the CV or photo

Replace `assets/Shukirgaliyev_CV.pdf` or `assets/studio.jpg` with the new file, keeping the same name. Update image width and height in all three homepages when changing the portrait dimensions.

## Publishing changes

```
git add -A
git commit -m "Describe the change"
git push
```

GitHub Pages rebuilds the site within about a minute of each push.

## Local preview

```
python3 -m http.server 8765
```

Then open http://localhost:8765 in a browser.

## Statistics

- Home pages: Google Analytics (tag in each page).
- Apps pages and browser games: `count.js`, which sends visits and a few events to GoatCounter. Dashboard: https://bekdaulet.goatcounter.com (private). No cookies, no names, no outside script.
- Events: `<game>: played 1 minute`, `played 10 minutes`, one "finished" event for each game, `download: <file>.apk`; Segiz Qyr also sends year started, year finished and report opened with age group and language.
- Games are copied here from other projects, so run `python3 tools/addcount.py` after each new copy. It is safe to run again.
- Not counted: devices switched off with the button on the Apps page, robots, Android apps.
