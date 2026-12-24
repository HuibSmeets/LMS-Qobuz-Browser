# Changelog

All notable changes to **Qobuz Browser** are listed here.
Versions follow `MAJOR.MINOR.PATCH`.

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
