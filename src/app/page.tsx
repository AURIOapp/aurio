import { RealityExperience } from "@/components/reality/RealityExperience";
import { TrainingSimulator } from "@/components/simulator/TrainingSimulator";
import "@/components/simulator/simulator.css";

export default function Home() {
  return (
    <>
      <RealityExperience />
      <TrainingSimulator />
      <noscript>
        <div className="noscript-fallback">
          <p className="eyebrow">AURIO / THE ORIGIN.</p>
          <h1>Intelligence, deployed.</h1>
          <p>
            AURIO is the agentic finance stack: an environment for deploying and
            orchestrating autonomous financial agents.
          </p>
          <p>
            This experience requires JavaScript. AURIO is pre-release: ALPHA,
            HUNTER, FORGE, SWARM, and NETWORK are in development, with GUARD
            planned as a future security layer.
          </p>
        </div>
      </noscript>
    </>
  );
}
