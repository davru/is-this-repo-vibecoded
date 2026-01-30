import {
  AbsoluteFill,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";

const { fontFamily } = loadFont("normal", {
  weights: ["300", "400", "700"],
  subsets: ["latin"],
});

export const OgImage: React.FC = () => {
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
          fontSize: 26,
          color: "#888",
          textAlign: "center",
          marginTop: 36,
        }}
      >
        Detect AI-generated code patterns in any GitHub repo
      </div>

      {/* CTA */}
      <div
        style={{
          marginTop: 48,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            fontSize: 18,
            color: "#aaa",
            textTransform: "uppercase",
            letterSpacing: 2,
          }}
        >
          Try it now
        </div>
        <div style={{ width: 1, height: 18, backgroundColor: "#333", opacity: 0.6 }} />
        <a
          href="https://isvibecoded.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 24,
            color: "#fff",
            fontWeight: 400,
            textDecoration: "none",
            padding: "12px 18px",
            borderRadius: 8,
            background: "linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0.1))",
            border: "1px solid rgba(255,255,255,0.18)",
            boxShadow: "0 18px 40px rgba(255,255,255,0.06), 0 4px 10px rgba(0,0,0,0.6)",
          }}
        >
          isvibecoded.com
        </a>
      </div>
    </AbsoluteFill>
  );
};
