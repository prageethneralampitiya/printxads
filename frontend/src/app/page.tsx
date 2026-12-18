import { CircularSlider } from "@/components/CircularSlider";
import { HomeSections } from "@/components/HomeSections";
import { LetsConnectSection } from "@/components/LetsConnectSection";
import { RotatingHero } from "@/components/RotatingHero";
import { WorksGallery } from "@/components/WorksGallery";

export default function Home() {
  return (
    <div className="bg-dark-canvas text-white">
      {/* Signature 3D 90-Degree Auto-Rotating Hero */}
      <RotatingHero />

      {/* Circular Slider Scrolling Stage */}
      <CircularSlider />

      {/* Customizable Ecosystem, Workflow & Formats */}
      <HomeSections />

      {/* 3-Row Auto-Moving & Draggable Our Works Gallery */}
      <WorksGallery />

      {/* 3D Interactive Let's Connect Footer Showcase */}
      <LetsConnectSection />
    </div>
  );
}
