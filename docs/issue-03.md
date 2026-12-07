# Issue 03 — The talkers at the top

Published 8 December 2026. `/issues/03` and the front page carry it.

The argument: Spotify Wrapped 2026's two most-streamed artists, Bad Bunny and
Drake, are the two least repetitive writers in the global top ten (median 19%
of lines repeated per song, against 30.65% for the archive), and they write the
longest songs. The year's top album, *DeBÍ TiRAR MáS FOToS*, repeats a median
15%; the year's top track, Djo's "End of Beginning", is 196 words.

## Sources

- Chart: Spotify Wrapped 2026 global top artists, announced 2 December 2026.
  https://www.musicbusinessworldwide.com/spotify-wrapped-2026-bad-bunny-is-the-platforms-most-streamed-artist-globally-for-a-record-fifth-time-with-over-19-5bn-streams/
  Only Bad Bunny's stream count (19.5bn+) was published.
- Lyric figures: `web/content/issues/03.json`, pulled from the production API
  (`/api/artist?name=…`) on 7 December 2026. Medians are computed over the
  returned `songs` list; averages come from the API's `stats` block.
- Archive baseline: `lyricstats/data/song_quantiles.json` (built 2026-09-21,
  1,409,509 sampled rows of 4,723,984 songs), 50th percentile.

## Caveats

- Catalogues are dataset snapshots capped at 500 songs (Drake 500, Arijit
  Singh 499), not complete discographies.
- Repetition = 1 − unique lines / total lines; exact-line matching only.
- Djo's catalogue holds namesake songs in French and Finnish, so it is used
  only for the single track, not for catalogue-wide figures.
- The essay makes no causal claim about why these artists are streamed.

To refresh the snapshot, re-run the same API calls and rewrite the JSON; the
page reads every lyric figure in the sidebar from it, and the prose numbers
should be checked against it by hand.
