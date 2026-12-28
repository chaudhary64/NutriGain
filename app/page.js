import Landing from "@/components/landing/Landing";
import "./landing.css";

const DESCRIPTION =
  "NutriGain counts meals against your macro targets and records every set as weight x reps, so calories, protein and training live in one daily log.";
const TITLE = "NutriGain | Meals, macros and lifts in one log";

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    images: [
      { url: "/og.png", width: 1200, height: 630, alt: "NutriGain dashboard" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

export default function LandingPage() {
  return <Landing />;
}
