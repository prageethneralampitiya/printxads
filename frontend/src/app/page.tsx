import { CircularSlider } from "@/components/CircularSlider";
import { HomeSections } from "@/components/HomeSections";
import { RotatingHero } from "@/components/RotatingHero";

export default function Home() {
  return (
    <div className="bg-dark-canvas text-white">
      {/* Signature 3D 90-Degree Auto-Rotating Hero */}
      <RotatingHero />

      {/* Circular Slider Scrolling Stage */}
      <CircularSlider />

      {/* Customizable Ecosystem, Workflow & Formats */}
      <HomeSections />
    </div>
  );
}
