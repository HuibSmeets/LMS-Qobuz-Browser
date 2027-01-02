# Changelog

All notable changes to **Qobuz Browser** are listed here.
Versions with three numbers are by CrystalGipsy. Those with four are by hsmeets: the first three numbers are the version by
CrystalGipsy they are based on.

## 0.1.59.1 — 2027-01-02

CrystalGipsy's version 0.1.59, with everything this version adds.

### Improvements
- The page is a part of Material's own, as CrystalGipsy has built it since 0.1.57: under Material's own top bar, filling its list, and moving with it. What 0.1.24.27 did for Material 6.6 is no longer needed.
- Search and Search within open across the top bar. A list's count is under its name.
- Qobuz favourites are also in the ⋮ at the top right of an album or an artist.
- Credits can be shown as tiles or as a list.
- A biography shows at its full length and scrolls with Similar Artists.
- The rest is as it was here: the album and artist pages, composers, labels with your own images and texts, the settings and the Dutch texts.

## 0.1.24.27 — 2027-01-02

Ready for Material 6.6.

### Improvements
- The page sits inside Material's own, so it moves along with Material 6.6: as pages slide, as Now Playing opens over it, and under your finger on a phone.

### Fixes
- In Material 6.6, album, artist and label pages opened off to one side until the window was resized, and so did the page after the Browse button. Thanks to CrystalGipsy, whose 0.1.57 showed the way.
- In Material 6.6, album covers and artist photos are sharp again.
- In Material 6.6 on a phone, a row of covers scrolls under your finger again.

## 0.1.24.26 — 2026-12-30

### Improvements
- A label's page shows an image and a text of your own, from the folder `qobuzbrowser/labels` beside LMS's settings: `<label>.png` (or jpg, webp), `<label>.md`, and `<label>.nl.md` for a text in one language. The README has the details.

## 0.1.24.25 — 2026-12-30

### Fixes
- A label's page no longer asks Qobuz for a logo and a text: Qobuz refuses that to the Qobuz plugin.

## 0.1.24.24 — 2026-12-30

### Improvements
- A label has a page of its own, laid out as an artist's: its latest release, albums, EPs and singles. Where Qobuz has them, with its logo, and the text about it behind the ⓘ.

### Fixes
- A © at the end of a biography or review shows as one, no longer as "&copy".

## 0.1.24.23 — 2026-12-30

### Improvements
- The plugin's information, the README and the licence say who made it: hsmeets, based on the version by CrystalGipsy.

## 0.1.24.22 — 2026-12-30

### Improvements
- An artist or composer Qobuz has no photo of gets one from the Music and Artist Information plugin, where LMS has that plugin and it finds one.

## 0.1.24.21 — 2026-12-30

### Fixes
- The ⓘ on a picture stays readable when pointed at while its text is shown. It was dark on dark.

## 0.1.24.20 — 2026-12-30

### Improvements
- Artist and composer pages have no play buttons any more: they put far more in the queue than anyone plays.
- The ⓘ (a review, a biography) is on the picture, at its lower right corner.

## 0.1.24.19 — 2026-12-30

### Improvements
- A composer's albums, EPs and singles go on past the first 200 releases too: More opens a list that reads on as you scroll, as a label's does.

## 0.1.24.18 — 2026-12-30

### Improvements
- A label's list no longer stops at 200 releases: more come as you scroll near its end, 200 of Qobuz's at a time. It opens with one request to Qobuz, where it took up to five. A sort or a search within goes through the label's first 1000 releases by itself, and further with Load more.

## 0.1.24.17 — 2026-12-30

### Improvements
- An album's composers have a lighter shade than its artists, and an outline, so the three kinds of buttons are told apart.

## 0.1.24.16 — 2026-12-30

### Improvements
- A classical album shows its composers as buttons, between its artists and the other buttons. Each opens the composer's page, with all the releases Qobuz has under their name. They can be switched off in the settings.

## 0.1.24.15 — 2026-12-30

### Improvements
- The buttons under an album (label, Credits, booklet, Qobuz) can each be switched on or off in the settings. Credits and Qobuz start switched off.

## 0.1.24.14 — 2026-12-30

### Improvements
- A track under a work's heading leaves the work's name out of its title: "I. Vivace". Point at it for the whole title.
- The page is in Dutch throughout where Material is (My Stuff is Mijn Qobuz).
- A long title under a cover takes a second line. Point at it for the whole title.

### For whoever makes the releases
- tools/release.py makes a release, after the tests in tests/.

## 0.1.24.13 — 2026-12-30

### Improvements
- With release types left out, a label's list goes on until it has 200 of the others. It looks through at most the label's first 1000 releases.

## 0.1.24.12 — 2026-12-30

### Improvements
- A label's releases leave out the release types you chose not to show on artist pages (albums, EPs, singles).

## 0.1.24.11 — 2026-12-29

### Improvements
- What is under an album's cover or an artist's photo is centred on a wide window too, as on a phone.

## 0.1.24.10 — 2026-12-29

### Improvements
- A cover or photo narrower than its column stands centred on the page's own background. A setting fills the space beside it with a blurred copy instead.

## 0.1.24.9 — 2026-12-29

### Improvements
- Album and artist pages have one layout on a wide window: the picture as wide as its column, the play buttons under it, with their words where they fit. A picture with less height than that is shown whole, over a blurred copy of itself, so the facts under it stay in view.

## 0.1.24.8 — 2026-12-29

### Improvements
- An artist's page has the album page's larger column on a wide window: a larger photo where there is room, its play buttons beside it where that helps.

## 0.1.24.7 — 2026-12-29

### Improvements
- On a wide window, an album's cover and the column under it are larger where there is room. Where the play buttons are icons only, they can stand beside the cover, so the cover gets their height.
- With a mouse, titles in a list use the row's whole width. Only the row you point at shortens its title, for its buttons.

## 0.1.24.6 — 2026-12-29

### Improvements
- Covers no longer have the Hi-Res label. A setting brings it back. Rows in a list keep it, after the title.

## 0.1.24.5 — 2026-12-29

### Improvements
- A settings page, in English and Dutch: choose what an artist's page shows (the latest release, songs, albums, EPs, singles, similar artists). All are shown until you choose otherwise.
- An artist's play buttons follow that choice: they play the songs, or, when songs are not shown, all the releases that are.

## 0.1.24.4 — 2026-12-29

### Fixes
- On a wide window, the first track of an album no longer slides out of view: the page itself could always scroll a little, taking the cover and the tracks with it. An album's facts that are longer than the window now scroll on their own, beside the tracks. The same goes for an artist's page.

## 0.1.24.3 — 2026-12-29

### Improvements
- An album's facts come straight under its title, with its artists and other links together below them.
- The sound quality and volume adjustment are plain text on the line of facts, no longer shaded.

## 0.1.24.2 — 2026-12-29

### Improvements
- An album's facts are tidier: two short lines, with the sound quality and volume adjustment as small tags.
- Everything you can open there is a pill: the artists, the label, Credits, the booklet and Qobuz's page. With more than five artists, the first four show and a "+3" pill shows the rest.
- The pills take Material's active colour, adjusted to stay readable in light and dark themes.

## 0.1.24.1 — 2026-12-29

By hsmeets, based on 0.1.24 by CrystalGipsy.

### Improvements
- Qobuz Browser's rows on Material's Home follow the genres picked in the genre filter. The last choice counts for the whole server. After updating, open the genre filter and tap OK once.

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
