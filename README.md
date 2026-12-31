# Qobuz Browser — for Lyrion Music Server

A more modern Material interface for the Qobuz streaming service plugin.

**The Qobuz plugin is needed for it to work.** Qobuz Browser is a UI interface to it only: the Qobuz plugin does the signing in, the browsing and the playing.

## Features

| Feature | What it does |
|---|---|
| **Discover** | New Releases, Bestsellers, In the Press, Qobuz Selection and Playlists on one page |
| **Genre filter** | Show Discover and its lists in one genre or several |
| **My Stuff** | Your favourite artists, releases and songs, your playlists and your purchases |
| **Album pages** | Cover, facts and tracks, with the review, awards, booklet and credits where Qobuz has them |
| **Artist pages** | Photo, biography, songs, releases and similar artists |
| **Credits** | Everyone on the album, with their roles and tracks, as tiles or a list |
| **Search** | Artists, releases, songs and playlists, with your recent searches |
| **Lists your way** | Sort, search within, grid or list, with your sort of releases remembered |
| **Play** | Play, shuffle, append or play next, from Material's own menus |
| **Qobuz favourites** | Add or remove an album or artist from its menu |
| **Home shelves** | Four Qobuz lists for Material's Home screen |
| **Any screen** | Desktop, tablet and phone, in your Material theme |

## The pages

### Discover

Qobuz's new releases, bestsellers, press picks and own selection, each with **More** for the whole list.

<img src="docs/images/desktop-discover.jpg" width="832" alt="Discover on a desktop, with rows of New Releases and Bestsellers">

### Genre filter

Tick one genre or several, and every row of Discover changes to them, playlists included. Your choice is remembered.

<img src="docs/images/desktop-genre-menu.jpg" width="408" alt="The genre dialog, with Jazz and Electronic ticked"> <img src="docs/images/desktop-genre-jazz.jpg" width="408" alt="Discover showing jazz and electronic">

### Playlists and My Stuff

Qobuz's playlists by category at the foot of Discover, and your own favourites, playlists and purchases.

<img src="docs/images/desktop-playlists.jpg" width="408" alt="The Playlists row of Discover, showing the Best of 2026 category"> <img src="docs/images/desktop-mystuff.jpg" width="408" alt="My Stuff: favourite artists and playlists">

### Lists

A list's tools are in its ⋮ menu: search within, sort, genre, and grid or list. The sort you pick for a list of releases is remembered: one for each list, one for all artists and one for all labels.

<img src="docs/images/desktop-list-tools.jpg" width="408" alt="The menu of a list: Search within, Sort, Genre and Toggle view"> <img src="docs/images/desktop-list-sort.jpg" width="408" alt="The sort choices: Qobuz order, alphabetically, by artist and album, or by year">

<img src="docs/images/desktop-list-within.jpg" width="408" alt="New Releases narrowed by a search within the list"> <img src="docs/images/desktop-list-rows.jpg" width="408" alt="New Releases as a list of rows">

### Albums

Play, append or play next from under the cover. The artists, label and credits are buttons below it, with the booklet where there is one. The info button opens the review and awards, and the ⋮ menu holds the rest, Qobuz favourites included. Credits lists everyone on the album with their roles and tracks, as tiles or a list.

<img src="docs/images/desktop-album.jpg" width="408" alt="An album page: cover, play buttons, facts and tracks"> <img src="docs/images/desktop-review.jpg" width="408" alt="The album review">

<img src="docs/images/desktop-album-menu.jpg" width="408" alt="The album menu, with Add to Qobuz favourites at the end"> <img src="docs/images/desktop-credits.jpg" width="408" alt="The credits of an album">

### Artists

The latest release, songs, albums, EPs and singles, with the biography and similar artists behind the info button.

<img src="docs/images/desktop-artist.jpg" width="408" alt="An artist page"> <img src="docs/images/desktop-biography.jpg" width="408" alt="The artist biography, with similar artists below it">

### Search

Artists, releases, songs and playlists from all of Qobuz.

<img src="docs/images/desktop-search.jpg" width="832" alt="Search results: artists, releases and songs">

### On a phone

The same pages and menus, in one column.

<img src="docs/images/phone-discover.jpg" width="196" alt="Discover on a phone"> <img src="docs/images/phone-genre-menu.jpg" width="196" alt="The genre dialog on a phone"> <img src="docs/images/phone-list-tools.jpg" width="196" alt="The menu of a list on a phone"> <img src="docs/images/phone-album.jpg" width="196" alt="An album on a phone">

<img src="docs/images/phone-artist.jpg" width="196" alt="An artist on a phone"> <img src="docs/images/phone-biography.jpg" width="196" alt="The artist biography on a phone"> <img src="docs/images/phone-credits.jpg" width="196" alt="The credits of an album on a phone"> <img src="docs/images/phone-search.jpg" width="196" alt="Search results on a phone">

## Requirements

- **Lyrion Music Server**
- **Qobuz plugin**, installed and signed in (tested with 3.7.6)
- **Material Skin 6.5.1** or later

## Installation

In LMS go to **Settings → Plugins → Additional Repositories** and add:

```
https://simonarnold002.github.io/LMS-Qobuz-Browser/repo.xml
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

## Credits

- [HuibSmeets](https://github.com/HuibSmeets): the look of the buttons under an album's cover, adapted from their fork, and the report behind the album page's scrolling fix ([issue #1](https://github.com/SimonArnold002/LMS-Qobuz-Browser/issues/1)).

## License

MIT, see [LICENSE](LICENSE).
