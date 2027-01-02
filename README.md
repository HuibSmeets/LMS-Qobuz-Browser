# Qobuz Browser — for Lyrion Music Server

A more modern Material interface for the Qobuz streaming service plugin.

**The Qobuz plugin is needed for it to work.** Qobuz Browser is a UI interface to it only: the Qobuz plugin does the signing in, the browsing and the playing.

This is a version by **hsmeets**, based on [the original by CrystalGipsy](https://github.com/SimonArnold002/LMS-Qobuz-Browser), version 0.1.24. The idea, the design and most of the work are theirs. Please don't report problems with this version to them.

## Features

| Feature | What it does |
|---|---|
| **Discover** | New Releases, Bestsellers, In the Press, Qobuz Selection and Playlists on one page |
| **Genre filter** | Show Discover and its lists in one genre or several |
| **My Stuff** | Your favourite artists, releases and songs, your playlists and your purchases |
| **Album pages** | Cover, facts and tracks, with the review, awards, booklet and credits where Qobuz has them |
| **Artist pages** | Photo, biography, songs, releases and similar artists |
| **Credits** | Everyone on the album, with their roles and tracks |
| **Search** | Artists, releases, songs and playlists, with your recent searches |
| **Lists your way** | Sort, search within, grid or list, with your sort of releases remembered |
| **Play** | Play, shuffle, append or play next, from Material's own menus |
| **Qobuz favourites** | Add or remove an album or artist from its menu |
| **Home shelves** | Four Qobuz lists for Material's Home screen |
| **Any screen** | Desktop, tablet and phone, in your Material theme |

## What this version adds

| Addition | What it does |
|---|---|
| **Genres on the Home page** | Material's Home rows follow the genres you pick |
| **Album pages** | Facts and links in one tidy block, movements without the name of their work, larger covers |
| **Composers** | A classical album lists its composers, each with a page of their own |
| **Label pages** | A label has a page like an artist's, with an image and text of your own if you like |
| **Labels and composers in full** | Their lists go on as you scroll, past the first 200 releases |
| **Missing photos** | Filled in by the Music and Artist Information plugin, if you have it |
| **Settings** | Choose which parts of artist, album and label pages you see |
| **Dutch** | The page and its settings, where Material is in Dutch |

The settings are in LMS under **Settings → Qobuz Browser**. Every change is in the [changelog](CHANGELOG.md). The pictures below are of this version, in Material's light theme.

## The pages

### Discover

Qobuz's new releases, bestsellers, press picks and own selection, each with **More** for the whole list.

<img src="docs/images/desktop-discover.jpg" width="832" alt="Discover on a desktop, with rows of New Releases and Bestsellers">

### Genre filter

Tick one genre or several, and every row of Discover changes to them, playlists included. Your choice is remembered.

<img src="docs/images/desktop-genre-menu.jpg" width="408" alt="The genre dialog, with Jazz and Classical ticked"> <img src="docs/images/desktop-genre-jazz.jpg" width="408" alt="Discover showing jazz and classical">

### Playlists and My Stuff

Qobuz's playlists by category at the foot of Discover, and your own favourites, playlists and purchases.

<img src="docs/images/desktop-playlists.jpg" width="832" alt="The Playlists row of Discover, showing the Best of 2026 category">

### Lists

A list's tools are in its ⋮ menu: search within, sort, genre, and grid or list. The sort you pick for a list of releases is remembered: one for each list, one for all artists and one for all labels.

<img src="docs/images/desktop-list-tools.jpg" width="408" alt="The menu of a list: Search within, Sort, Genre and Toggle view"> <img src="docs/images/desktop-list-sort.jpg" width="408" alt="The sort choices: Qobuz order, alphabetically or by artist and album">

<img src="docs/images/desktop-list-within.jpg" width="408" alt="New Releases narrowed by a search within the list"> <img src="docs/images/desktop-list-rows.jpg" width="408" alt="New Releases as a list of rows">

### Albums

Play, append or play next from under the cover. The info button opens the review and awards, the ⋮ menu holds the rest, Qobuz favourites included, and Credits lists everyone on the album with their roles and tracks.

<img src="docs/images/desktop-album.jpg" width="408" alt="An album page: cover, play buttons, facts and tracks"> <img src="docs/images/desktop-review.jpg" width="408" alt="The album review">

<img src="docs/images/desktop-credits.jpg" width="408" alt="The credits of an album">

### Artists

Songs, albums, EPs and singles, with the biography and similar artists behind the info button.

<img src="docs/images/desktop-artist.jpg" width="408" alt="An artist page"> <img src="docs/images/desktop-biography.jpg" width="408" alt="The biography of a composer">

### Composers and labels

Tap a composer or the label under an album's cover for all their releases. The list goes on as you scroll.

<img src="docs/images/desktop-composer.jpg" width="408" alt="The page of a composer, with a photo and albums"> <img src="docs/images/desktop-label.jpg" width="408" alt="The page of a label, with its albums and singles">

### Search

Artists, releases, songs and playlists from all of Qobuz.

<img src="docs/images/desktop-search.jpg" width="832" alt="Search results: artists, releases and songs">

### On a phone

The same pages and menus, in one column.

<img src="docs/images/phone-discover.jpg" width="196" alt="Discover on a phone"> <img src="docs/images/phone-genre-menu.jpg" width="196" alt="The genre dialog on a phone"> <img src="docs/images/phone-list-tools.jpg" width="196" alt="The menu of a list on a phone"> <img src="docs/images/phone-album.jpg" width="196" alt="An album on a phone">

<img src="docs/images/phone-artist.jpg" width="196" alt="An artist on a phone"> <img src="docs/images/phone-biography.jpg" width="196" alt="A biography on a phone"> <img src="docs/images/phone-credits.jpg" width="196" alt="The credits of an album on a phone"> <img src="docs/images/phone-search.jpg" width="196" alt="Search results on a phone">

## Your own label images and texts

Qobuz keeps its label logos and texts to its own apps, so a label's page has a plain disc. You can give it an image and a text of your own. Put them in the folder `qobuzbrowser/labels`, which the plugin makes in LMS's `prefs` folder (LMS shows where that is under **Settings → Information**). An update of the plugin leaves it alone.

| File | What it is |
|---|---|
| `Deutsche Grammophon (DG).png` | The image: png, jpg or webp, best square and about 600 × 600 |
| `Deutsche Grammophon (DG).md` | The text, for any language without one of its own |
| `Deutsche Grammophon (DG).nl.md` | The text in Dutch (`en`, `de`, `fr` and so on for others) |

- Name the file after the label as Qobuz writes it. Capitals, accents and punctuation don't matter, and what is in brackets at the end may be left out.
- Each file is optional. The text opens with the info button.
- The text can have headings, lists, bold, italic and links in Markdown.
- Reload the page to see a new file.

On a Mac, `tools/labels.py` makes these files from Wikipedia, in English and Dutch. Give it label names, or the address of the right article after Qobuz's name for the label:

```bash
python3 tools/labels.py "ECM Records" "Decca Music Group Ltd.=https://en.wikipedia.org/wiki/Decca_Records"
```

The files go to **Qobuz labels** in your Documents. Look through them, then copy them to the folder on your LMS. The texts come under Wikipedia's licence, so leave their last line in. A logo mostly belongs to its label, so don't publish those.

## Requirements

- **Lyrion Music Server**
- **Qobuz plugin**, installed and signed in (tested with 3.7.6)
- **Material Skin 6.5.1** or later

## Installation

In LMS go to **Settings → Plugins → Additional Repositories** and add:

```
https://raw.githubusercontent.com/HuibSmeets/LMS-Qobuz-Browser/main/repo.xml
```

Then install **Qobuz Browser** from the plugin list and restart LMS.

### Refresh Material

**Qobuz Browser doesn't show until Material has been refreshed.** Once LMS has restarted, do this in every browser you use Material in:

| System | How to refresh |
|---|---|
| **Windows** | Chrome, Edge, Firefox: **Ctrl + F5** or **Ctrl + Shift + R** |
| **macOS** | Safari: **Option + Command + R**. Chrome, Edge, Firefox: **Command + Shift + R** |
| **Linux, ChromeOS** | Chrome, Firefox: **Ctrl + Shift + R** |
| **iPhone, iPad** | Safari: the reload arrow in the address bar. Chrome: **⋯ → Reload** (iPad: the reload button) |
| **Android** | Chrome, Firefox: **⋮**, then the reload arrow |

If Material is on your Home Screen as an app, close it fully and open it again.

Refresh the same way after an update.

Open the plugin from **Apps → Qobuz Browser**.

## License

MIT, see [LICENSE](LICENSE). Original by CrystalGipsy, changes by hsmeets.
