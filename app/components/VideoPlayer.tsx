"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import "./VideoPlayer.css";

const STREAM_URL =
  "https://livetv.tarangplus.in/tarangtv-origin/live/playlist.m3u8";

type NetworkQuality = "poor" | "fair" | "good" | "excellent";

export default function VideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWrapperRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [quality, setQuality] = useState<NetworkQuality>("good");
  const [networkSpeed, setNetworkSpeed] = useState<number>(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Monitor network speed and adjust quality automatically
  useEffect(() => {
    let networkCheckInterval: NodeJS.Timeout;

    const checkNetworkQuality = () => {
      if (!hlsRef.current) return;

      const hls = hlsRef.current;

      // Get bitrate estimate from HLS.js
      const speedMbps = (hls as any).bandwidthEstimate / 1000000 || 0;
      setNetworkSpeed(Math.max(0, speedMbps));

      // Determine quality based on network speed
      let newQuality: NetworkQuality;
      if (speedMbps < 1) {
        newQuality = "poor";
      } else if (speedMbps < 2.5) {
        newQuality = "fair";
      } else if (speedMbps < 5) {
        newQuality = "good";
      } else {
        newQuality = "excellent";
      }

      setQuality(newQuality);

      // Adjust HLS quality level based on network
      if (hls.levels && hls.levels.length > 0) {
        let targetLevel = 0;

        switch (newQuality) {
          case "poor":
            targetLevel = 0; // Lowest quality
            break;
          case "fair":
            targetLevel = Math.floor(hls.levels.length * 0.33);
            break;
          case "good":
            targetLevel = Math.floor(hls.levels.length * 0.66);
            break;
          case "excellent":
            targetLevel = hls.levels.length - 1; // Highest quality
            break;
        }

        if (hls.currentLevel !== targetLevel) {
          hls.currentLevel = targetLevel;
        }
      }
    };

    // Check network quality periodically
    networkCheckInterval = setInterval(checkNetworkQuality, 3000);

    return () => {
      clearInterval(networkCheckInterval);
    };
  }, []);

  // Monitor buffering events
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleBuffering = () => {
      setIsBuffering(true);
    };

    const handlePlaying = () => {
      setIsBuffering(false);
    };

    video.addEventListener("waiting", handleBuffering);
    video.addEventListener("playing", handlePlaying);

    return () => {
      video.removeEventListener("waiting", handleBuffering);
      video.removeEventListener("playing", handlePlaying);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (Hls.isSupported()) {
      const hls = new Hls({
        lowLatencyMode: true,
        enableWorker: true,
        startLevel: -1, // Let HLS.js auto-select
      });

      hlsRef.current = hls;
      hls.loadSource(STREAM_URL);
      hls.attachMedia(video);

      // Don't mute by default - let user control volume
      video.muted = false;

      // Log HLS events
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        console.log("HLS manifest parsed");
      });

      hls.on(Hls.Events.LEVEL_SWITCHING, (event, data) => {
        console.log(`Quality switched to level: ${data.level}`);
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          console.error("Fatal HLS error:", data);
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = STREAM_URL;
      video.muted = false;
    }
  }, []);

  // Handle fullscreen toggle
  const handleFullscreen = async () => {
    const wrapper = videoWrapperRef.current;
    if (!wrapper) return;

    try {
      if (!isFullscreen) {
        // Enter fullscreen
        if (wrapper.requestFullscreen) {
          await wrapper.requestFullscreen();
        } else if ((wrapper as any).webkitRequestFullscreen) {
          await (wrapper as any).webkitRequestFullscreen();
        } else if ((wrapper as any).mozRequestFullScreen) {
          await (wrapper as any).mozRequestFullScreen();
        } else if ((wrapper as any).msRequestFullscreen) {
          await (wrapper as any).msRequestFullscreen();
        }
        setIsFullscreen(true);
      } else {
        // Exit fullscreen
        if (document.fullscreenElement || (document as any).webkitFullscreenElement) {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            await (document as any).webkitExitFullscreen();
          } else if ((document as any).mozCancelFullScreen) {
            await (document as any).mozCancelFullScreen();
          }
        }
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error("Fullscreen toggle failed:", err);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement || 
        (document as any).webkitFullscreenElement
      );
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
    };
  }, []);

  return (
    <div className="video-container justify-items-center flex items-center ">
      <div className="video-wrapper" ref={videoWrapperRef}>
        {/* Fullscreen Button */}
        <button
          onClick={handleFullscreen}
          className="fullscreen-button"
          title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        >
          {isFullscreen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          )}
        </button>

        <video
          ref={videoRef}
          controls
          autoPlay
          playsInline
          className="video"
        />
        
        {/* Status Indicator */}
        <div className={`status-indicator status-${quality}`}>
          <div className="status-dot"></div>
          <div className="status-info">
            <span className="status-quality">{quality.toUpperCase()}</span>
            <span className="status-speed">{networkSpeed.toFixed(1)} Mbps</span>
          </div>
        </div>

        {/* Buffering Indicator */}
        {isBuffering && (
          <div className="buffering-indicator">
            <div className="spinner"></div>
            <span>Buffering...</span>
          </div>
        )}
      </div>
    </div>
  );
}
