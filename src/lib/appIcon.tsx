import { ImageResponse } from "next/og";

// The NearMe+ "N" logo as a square PNG, used by the web app manifest and the iOS home-screen icon.
export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #5b3bf5, #c026d3)",
          color: "white",
          fontSize: size * 0.62,
          fontWeight: 800,
        }}
      >
        N
      </div>
    ),
    { width: size, height: size },
  );
}
