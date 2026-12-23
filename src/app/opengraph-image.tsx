import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "TokenTrim by Meterline — Free LLM Cost Optimizer";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0b0f14 0%, #0e1d16 65%, #0b0f14 100%)",
          color: "#edf2f7",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 24, fontWeight: 700, color: "#22c55e", letterSpacing: 3 }}>
          TOKENTRIM BY METERLINE
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 70, fontWeight: 800, lineHeight: 1.08, letterSpacing: -2 }}>
            Cut your LLM API bill without lowering quality.
          </div>
          <div style={{ fontSize: 28, color: "#98a8bc", maxWidth: 960, lineHeight: 1.35 }}>
            Compare 6 providers, prompt caching, 24h batch pricing, and routing in 60 seconds.
            Free, deterministic math, no login.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #223041",
            paddingTop: 22,
            fontSize: 22,
            color: "#98a8bc",
          }}
        >
          <span>OpenAI · Anthropic · Gemini · Mistral · DeepSeek · Llama</span>
          <span style={{ color: "#22c55e", fontWeight: 700 }}>Try it free →</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
