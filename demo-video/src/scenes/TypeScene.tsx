import { loadFont } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const { fontFamily } = loadFont("normal", {
  weights: ["300", "400", "500", "700"],
  subsets: ["latin"],
});
const { fontFamily: monoFamily } = loadMono("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

const REPO_TEXT = "facebook/react";
const INPUT_ROW_HEIGHT = 80;

export const TypeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const boxProgress = spring({
    frame,
    fps,
    config: { damping: 200 },
  });

  const typeDelay = 12;
  const charsVisible = Math.min(
    REPO_TEXT.length,
    Math.max(0, Math.floor((frame - typeDelay) * 0.9))
  );
  const typedText = REPO_TEXT.slice(0, charsVisible);
  const typingComplete = charsVisible >= REPO_TEXT.length;
  const showCursor = !typingComplete && frame >= typeDelay && frame % 14 < 9;

  // Button click: brief invert after typing completes
  const clickFrame = typeDelay + Math.ceil(REPO_TEXT.length / 0.9) + 6;
  const clickBrightness = interpolate(
    frame,
    [clickFrame, clickFrame + 3, clickFrame + 8],
    [1, 0.75, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        justifyContent: "center",
        alignItems: "center",
        fontFamily,
      }}
    >
      <div
        style={{
          opacity: boxProgress,
          width: 1200,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
        }}
      >
        <div
          style={{
            fontSize: 20,
            color: "#555",
            letterSpacing: 3,
            textTransform: "uppercase",
            marginBottom: 6,
          }}
        >
          Enter a GitHub repository
        </div>

        <div
          style={{
            display: "flex",
            width: "100%",
            height: INPUT_ROW_HEIGHT,
            overflow: "hidden",
          }}
        >
          {/* Input area */}
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              height: INPUT_ROW_HEIGHT,
              border: "2px solid #333",
              borderRight: "none",
              boxSizing: "border-box",
            }}
          >
            {/* GitHub icon */}
            <div style={{ padding: "0 24px 0 28px", display: "flex", alignItems: "center" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2">
                <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
              </svg>
            </div>

            {/* Typed text — uses invisible placeholder to keep height stable */}
            <div
              style={{
                flex: 1,
                fontSize: 30,
                fontFamily: monoFamily,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                height: "100%",
              }}
            >
              <span style={{ visibility: typedText.length > 0 ? "visible" : "hidden" }}>
                {typedText.length > 0 ? typedText : "X"}
              </span>
              {showCursor && <span style={{ color: "#fff" }}>|</span>}
            </div>
          </div>

          {/* Analyze button */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              padding: "0 48px",
              height: INPUT_ROW_HEIGHT,
              backgroundColor: `rgb(${Math.round(255 * clickBrightness)}, ${Math.round(255 * clickBrightness)}, ${Math.round(255 * clickBrightness)})`,
              fontFamily,
              fontSize: 25,
              fontWeight: 400,
              color: "#000",
              boxSizing: "border-box",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <span>Analyze</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
