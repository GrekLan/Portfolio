import { ImageResponse } from "next/og";
import { profile } from "@/data/content";

// Edge runtime: @vercel/og's Node build fails to resolve its font path on Windows.
export const runtime = "edge";
export const alt =`${profile.name} · ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#0e0e10",
          color: "#ece8e0",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 6, color: "#9a958c", textTransform: "uppercase" }}>
          <span>Portfolio</span>
          <span>Chapter 01</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 150, lineHeight: 0.9, letterSpacing: -4 }}>{profile.firstName}</div>
          <div style={{ fontSize: 150, lineHeight: 0.9, letterSpacing: -4, color: "#8ab4ff", fontStyle: "italic" }}>{profile.lastName}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 30, color: "#ece8e0" }}>
          <div style={{ width: 60, height: 1, background: "#ece8e0" }} />
          {profile.subtitleParts.join(" · ")}
        </div>
      </div>
    ),
    size,
  );
}
