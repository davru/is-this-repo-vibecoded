import { loadFont } from "@remotion/google-fonts/Inter";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const { fontFamily } = loadFont("normal", {
  weights: ["300", "400", "700"],
  subsets: ["latin"],
});

export const ResultScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 200 },
  });

  const targetScore = 12;
  const displayScore = Math.round(
    interpolate(frame, [5, 22], [0, targetScore], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const barWidth = interpolate(frame, [5, 25], [0, targetScore], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const breakdownProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 200 },
    delay: 12,
  });

  const ctaProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 200 },
    delay: 30,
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
      <div
        style={{
          opacity: cardProgress,
          transform: `scale(${interpolate(cardProgress, [0, 1], [0.92, 1])})`,
          border: "2px solid #222",
          width: 1060,
          padding: "28px 36px",
        }}
      >
        {/* Header row */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: 20,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 14,
                color: "#555",
                textTransform: "uppercase",
                letterSpacing: 3,
                marginBottom: 6,
              }}
            >
              Analysis Result
            </div>
            <div style={{ fontSize: 48, fontWeight: 300, color: "#fff" }}>
              Low Risk
            </div>
            <div style={{ fontSize: 18, color: "#666", marginTop: 4 }}>
              facebook/react
            </div>
          </div>

          <div
            style={{
              border: "2px solid #333",
              padding: "10px 24px",
              fontSize: 38,
              fontWeight: 700,
              color: "#fff",
            }}
          >
            {displayScore}%
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ width: "100%", height: 3, backgroundColor: "#1a1a1a", marginBottom: 28 }}>
          <div
            style={{
              width: `${barWidth}%`,
              height: "100%",
              backgroundColor: "#fff",
            }}
          />
        </div>

        {/* Breakdown */}
        <div
          style={{
            opacity: breakdownProgress,
            transform: `translateY(${interpolate(breakdownProgress, [0, 1], [10, 0])}px)`,
            display: "flex",
            gap: 40,
          }}
        >
          {[
            { label: "Commits", score: 15 },
            { label: "Code", score: 8 },
            { label: "Metadata", score: 12 },
          ].map(({ label, score }) => (
            <div key={label} style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  color: "#555",
                  textTransform: "uppercase",
                  letterSpacing: 3,
                  marginBottom: 8,
                }}
              >
                {label}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: 34, fontWeight: 300, color: "#fff" }}>{score}</span>
                <span style={{ fontSize: 15, color: "#444" }}>/ 100</span>
              </div>
              <div style={{ width: "100%", height: 3, backgroundColor: "#1a1a1a", marginTop: 6 }}>
                <div style={{ width: `${score}%`, height: "100%", backgroundColor: "#444" }} />
              </div>
              <div style={{ fontSize: 12, color: "#444", marginTop: 6 }}>
                Minimal AI indicators
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div
        style={{
          opacity: ctaProgress,
          transform: `translateY(${interpolate(ctaProgress, [0, 1], [12, 0])}px)`,
          marginTop: 22,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div style={{ fontSize: 15, color: '#aaa', textTransform: 'uppercase', letterSpacing: 2 }}>Try it now</div>
        <div style={{ width: 1, height: 14, backgroundColor: '#333', opacity: 0.6 }} />
        <a
          href="https://isvibecoded.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 20,
            color: '#fff',
            fontWeight: 400,
            textDecoration: 'none',
            padding: '8px 14px',
            borderRadius: 6,
            background: 'linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0.1))',
            border: '1px solid rgba(255,255,255,0.18)',
            boxShadow: '0 18px 40px rgba(255,255,255,0.06), 0 4px 10px rgba(0,0,0,0.6)'
          }}
        >
          isvibecoded.com
        </a>
      </div>
    </AbsoluteFill>
  );
};
