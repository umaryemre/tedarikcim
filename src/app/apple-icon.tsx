import { ImageResponse } from "next/og";

// Ana ekrana eklenince görünen simge; derlemede bir kez üretilir. Renkler paletteki safran ve koyu petroldür.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleSimgesi() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f0b43c",
        }}
      >
        <svg viewBox="0 0 32 32" width="180" height="180">
          <path d="M7 8h8v16h-3.5V12.5H7z" fill="#04262f" />
          <path d="M17 8h8v4.5h-4.5V24H17z" fill="#04262f" />
        </svg>
      </div>
    ),
    size,
  );
}
