# Changelog

All notable changes to **Qobuz Browser** are listed here.
Versions follow `MAJOR.MINOR.PATCH`.

## 0.1.59 — 2027-01-01

A biography you can read at full length, and a search field that opens empty.

### Improvements
- On a computer, or a tablet on its side, an artist's biography shows in full and scrolls with Similar Artists. It no longer sits in a small box of its own.
- The Qobuz search field is empty each time you open it, with your recent searches under it.

### Fixes
- The play buttons on a list's rows change colour as soon as you switch between a dark and a light theme.

## 0.1.57 — 2027-01-01

The page now sits inside Material's own, works with Material 6.6.0, and uses Material's top bar.

### Improvements
- Works with Material 6.6.0, its moving pages included. Material 6.5.1 and later still work.
- The top bar is Material's own: its Back, Home and list of steps, with a list's count under its name.
- Search and Search within open across the top bar, as Material's own search does.
- With several genres picked, the genre button stays short. Point at it with a mouse to see them all.
- A swipe on any cover changes no page on a tablet too, as in Material.

### Fixes
- In Material 6.6.0, pages no longer open off to one side.
- In Material 6.6.0, album covers, artist photos and playlist pictures are sharp again.
- In Material 6.6.0 on a phone, a row of covers scrolls under your finger again.
- The genre button no longer runs over the tabs when several genres are picked.

## 0.1.35 — 2026-12-31

A tidier album and artist page, one picture size throughout, and Qobuz favourites in the ⋮ at the top.

### Improvements
- An album's artists, label, credits and booklet are buttons under its cover, and its details take two lines. Ten artists show at most; More lists them all.
- Every album and artist has the same size of picture in a window.
- An artist's Latest release always sits under the photo and fits the room there. The name and counts that stood there are gone: the name is at the top of the page.
- Add to or Remove from Qobuz favourites is the last choice in the ⋮ at the top right of an artist or album. For an artist it was beside the name under the photo.
- Credits can be shown as tiles or a list, and remembers your choice.
- Every ⋮ and the buttons at the top stand where Material puts its own.
- A swipe on a row's heading does what it does in Material again. A swipe on a row of covers still changes no page, now on a tablet too.

### Fixes
- In a wide window the first track no longer slides under the title bar. Thanks to HuibSmeets for the report.
- Album and artist pages no longer show two scroll bars. In a low window the page scrolls as one.
- An album's list of Qobuz Goodies opens inside the window.
- A long biography no longer squeezes its heading.

## 0.1.24 — 2026-12-28

Swiping on a phone, favourites that stay in step, and Back through your searches.

### Improvements
- My Stuff updates as soon as you add or remove a Qobuz favourite.
- Every search is a step of its own: Back returns to the search before it.
- A cover that fails to load shows Material's default cover.

### Fixes
- On a phone, a swipe on a row of covers or its heading no longer opens Now Playing or the queue.
- After a favourite is removed, the others still open and play themselves, not the one next to them.
- An album not out yet opens correctly from a list in a genre, with its own menu.
- A search that finds nothing says so. The page was blank before.
- Hi-Res badges show when Discover opens in a remembered genre.
- Picking a playlists category while another is still loading no longer shows the wrong playlists.
- An artist's biography stays open while a search within the artist finishes.
- Show image closes the floating queue first, as in Material.

## 0.1.18 — 2026-12-26

Several genres at once, a remembered sort, compositions as in Material's own library, and Qobuz Goodies that open.

### Improvements
- The genre filter takes several genres at once: tick them, then OK. They are remembered, and Qobuz's playlists follow them.
- The sort you pick for a list of releases is remembered: one for each list, one for all artists and one for all labels. An artist's page has the same sorts as its lists.
- Compositions stand where the Qobuz plugin's Work playlist position puts them: before the tracks, after them, or as headings over them.
- Every composition heading plays, and a tap on a composition or disc heading opens its menu.
- The links on an album's page are underlined.

### Fixes
- Qobuz Goodies opens its PDF on the first tap, as a booklet does. Safari blocked it before.
- Back to a sorted or searched artist returns to where you were.
- An artist that loads slowly no longer replaces the one you have since opened.
- An album's artist is a link only where Qobuz has an artist page to open.
- Sorting an artist's releases no longer sorts its songs by year.

## 0.1.9 — 2026-12-24

A clean-up of the page's code, three fixes, and install notes on refreshing Material.

### Improvements
- Repeated code brought together in one place, and unused code and styles removed. The pages look and work as before.
- Checked against Qobuz plugin 3.7.6, so LMS no longer logs a version warning at start.
- README: how to refresh Material after installing, for each system.

### Fixes
- Tiles are the same size as Material's in a wide window with the queue pinned.
- A cover that fails to load is asked for again after a sort, a search within the list or a change of view.
- A long list no longer uses more memory with each letter typed in search within.
- When Qobuz sends a message in place of a genre's lists, the message is shown.

## 0.1.8 — 2026-12-24

First main release: a more modern Material interface for the Qobuz streaming service plugin. The Qobuz plugin is needed for it to work.
