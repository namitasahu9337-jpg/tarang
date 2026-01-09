import Image from "next/image";
import VideoPlayer from "@/app/components/VideoPlayer";

export default function Home() {
  return (
    <main className="container">
      <header className="header">
        <h1>📺 Tarang TV</h1>
        <span className="live">LIVE</span>
      </header>

      <VideoPlayer />

      <footer className="footer">
        Streaming Live • Web Player
      </footer>
    </main>
  );
}
