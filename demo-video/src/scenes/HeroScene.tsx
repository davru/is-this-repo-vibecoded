import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily } = loadFont("normal", {
  weights: ["300", "400", "700"],
  subsets: ["latin"],
});

export const HeroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 200 },
  });
  const titleY = interpolate(titleProgress, [0, 1], [50, 0]);

  const subtitleProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 200 },
    delay: 6,
  });
  const subtitleY = interpolate(subtitleProgress, [0, 1], [20, 0]);

  const tagProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 200 },
    delay: 3,
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        justifyContent: "center",
        alignItems: "center",
        fontFamily,
      }}
    >
      {/* Tag */}
      <div
        style={{
          opacity: tagProgress,
          transform: `scale(${interpolate(tagProgress, [0, 1], [0.8, 1])})`,
          border: "1px solid #333",
          padding: "10px 28px",
          fontSize: 18,
          color: "#aaa",
          letterSpacing: 5,
          textTransform: "uppercase",
          marginBottom: 44,
        }}
      >
        AI Code Detection
      </div>

      {/* Title */}
      <div
        style={{
          opacity: titleProgress,
          transform: `translateY(${titleY}px)`,
          fontSize: 120,
          fontWeight: 300,
          color: "#fff",
          textAlign: "center",
          lineHeight: 1.05,
          letterSpacing: -4,
        }}
      >
        Is this repo <span style={{ fontStyle: "italic" }}>vibe coded</span>?
      </div>

      {/* Subtitle */}
      <div
        style={{
          opacity: subtitleProgress,
          transform: `translateY(${subtitleY}px)`,
          fontSize: 32,
          color: "#888",
          textAlign: "center",
          marginTop: 36,
        }}
      >
        Detect AI-generated code patterns in any GitHub repo
      </div>
    </AbsoluteFill>
  );
};
