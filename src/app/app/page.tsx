import type { Metadata } from "next";
import { AgentConsole } from "./AgentConsole";
import "./console.css";

export const metadata: Metadata = {
  title: "AURIO Agent Console",
  description: "Deploy and monitor bounded read-only market analysis agents.",
};

export default function AppPage() {
  return <AgentConsole />;
}
