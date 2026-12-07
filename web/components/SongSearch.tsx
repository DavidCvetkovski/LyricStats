"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArtistAutocomplete } from "@/components/ArtistAutocomplete";
import { TitleAutocomplete } from "@/components/TitleAutocomplete";
import { getArtistTitles } from "@/lib/api";
import { loadLastSong, saveLastSong } from "@/lib/lastSearch";
import { songPath } from "@/lib/slug";

export function SongSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const [artist, setArtist] = useState("");
  const [title, setTitle] = useState("");
  const [recent, setRecent] = useState<{ artist: string; title: string } | null>(null);
  const [titles, setTitles] = useState<string[]>([]);
  const titlesFor = useRef("");
  // The catalogue's own name for what was typed ("Mumford & Sons" is filed as
  // "Mumford And Sons"): a slug of the typed name would lose the "&".
  const resolved = useRef<{ typed: string; name: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Old links carried the song in the query string; send them to its page.
  useEffect(() => {
    const a = params.get("artist")?.trim();
    const t = params.get("title")?.trim();
    if (a && t) {
      router.replace(songPath(a, t));
      return;
    }
    // Offered as a link below the form rather than typed into the fields,
    // which made them look filled in (and typing appended to the old name).
    setRecent(loadLastSong());
  }, [params, router]);

  // The title field offers the artist's catalogue once we know the artist.
  function loadTitles(name: string) {
    const wanted = name.trim();
    if (wanted.length < 2 || wanted.toLowerCase() === titlesFor.current) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    getArtistTitles(wanted, ac.signal)
      .then((r) => {
        if (ac.signal.aborted) return;
        titlesFor.current = wanted.toLowerCase();
        resolved.current = r.titles.length ? { typed: wanted.toLowerCase(), name: r.name } : null;
        setTitles(r.titles);
      })
      .catch(() => {
        /* the field still works without suggestions */
      });
  }

  function go(hash = "", chosen = title) {
    const a = artist.trim();
    const t = chosen.trim();
    if (!a || !t) return;
    saveLastSong({ artist: a, title: t });
    const known = resolved.current?.typed === a.toLowerCase() ? resolved.current.name : a;
    router.push(songPath(known, t) + hash);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    go();
  }

  return (
    <div>
      <header className="border-b border-rule-strong pb-6 sm:pb-8">
        <p className="smallcaps mb-2">Section II — On a Song</p>
        <h2 className="display text-ink" style={{ fontSize: "clamp(2.25rem, 8vw, 4rem)" }}>
          One song, read closely.
        </h2>
        <p className="mt-3 font-serif italic text-lg sm:text-xl text-ink-soft max-w-2xl">
          Name the artist and the song. We set the words in type, count them, time the lines,
          and mark what comes back.
        </p>
      </header>

      <form onSubmit={onSubmit} className="mt-8 sm:mt-10 grid gap-6 sm:gap-8 sm:grid-cols-2">
        <label className="block">
          <span className="smallcaps mb-1 block">The Artist</span>
          <ArtistAutocomplete
            value={artist}
            onChange={setArtist}
            onPick={loadTitles}
            placeholder="Any artist"
            autoFocus
          />
        </label>
        <label className="block">
          <span className="smallcaps mb-1 block">The Song</span>
          <TitleAutocomplete
            value={title}
            onChange={setTitle}
            onPick={(t) => go("", t)}
            titles={titles}
            placeholder="One of their songs"
            onFocus={() => loadTitles(artist)}
          />
        </label>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button type="submit" className="pill" disabled={!artist.trim() || !title.trim()}>
            Read it →
          </button>
          <button
            type="button"
            className="pill pill-ghost"
            disabled={!artist.trim() || !title.trim()}
            onClick={() => go("#text")}
          >
            Just the words
          </button>
          {recent && !artist && !title && (
            <Link
              href={songPath(recent.artist, recent.title)}
              prefetch={false}
              className="text-sm text-ink-mute hover:text-accent"
            >
              Last time: <span className="font-serif italic text-base text-ink underline decoration-rule-strong underline-offset-4">{recent.title}</span>
            </Link>
          )}
        </div>
      </form>

    </div>
  );
}
