import { ImageResponse } from "next/og";

// Ana ekrana eklenince görünen simge; derlemede bir kez üretilir. Renk `--primary` karşılığıdır.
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
          background: "#17559b",
          color: "white",
          fontSize: 120,
        }}
      >
        T
      </div>
    ),
    size,
  );
}
