export default function manifest() {
  return {
    name: "DealCheck PK",
    short_name: "DealCheck",
    description:
      "AI Used-Market Listing & Scam Auditor for OLX, PakWheels, and WhatsApp deals in Pakistan.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any maskable",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
