import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily } = loadFont("normal", {
  weights: ["300", "400"],
  subsets: ["latin"],
});

export const AnalyzingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rotation = interpolate(frame, [0, fps * 0.5], [0, 360]);

  const dot1 = frame % 20 > 3 ? 1 : 0.2;
  const dot2 = frame % 20 > 8 ? 1 : 0.2;
  const dot3 = frame % 20 > 13 ? 1 : 0.2;

  const progressWidth = interpolate(frame, [0, 45], [0, 100], {
    extrapolateRight: "clamp",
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
      {/* Spinner */}
      <svg
        width="52"
        height="52"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        style={{ transform: `rotate(${rotation}deg)`, marginBottom: 20 }}
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>

      <div style={{ fontSize: 28, color: "#bbb", marginBottom: 32 }}>
        Analyzing repository patterns
        <span style={{ opacity: dot1 }}>.</span>
        <span style={{ opacity: dot2 }}>.</span>
        <span style={{ opacity: dot3 }}>.</span>
      </div>

      {/* Progress bar */}
      <div style={{ width: 750, height: 4, backgroundColor: "#222" }}>
        <div
          style={{
            width: `${progressWidth}%`,
            height: "100%",
            backgroundColor: "#fff",
          }}
        />
      </div>

      {/* Checklist */}
      <div
        style={{
          marginTop: 30,
          display: "flex",
          gap: 44,
          fontSize: 18,
          color: "#666",
        }}
      >
        {[
          { label: "Commits", delay: 6 },
          { label: "Code", delay: 14 },
          { label: "Metadata", delay: 22 },
        ].map(({ label, delay }) => {
          const done = frame > delay;
          return (
            <div key={label} style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ color: done ? "#fff" : "#333", fontSize: 16 }}>
                {done ? "+" : "-"}
              </span>
              <span style={{ color: done ? "#aaa" : "#444" }}>{label}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
