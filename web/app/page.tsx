import type { Metadata } from "next";
import { ArtistExplorer } from "@/components/ArtistExplorer";

// The front page is the artist explorer. The journal lives at /issues.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function FrontPage() {
  return <ArtistExplorer />;
}
