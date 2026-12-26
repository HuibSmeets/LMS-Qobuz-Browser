# Changelog

All notable changes to **Qobuz Browser** are listed here.
Versions follow `MAJOR.MINOR.PATCH`.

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
