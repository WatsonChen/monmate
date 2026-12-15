import { ScenarioPage, scenarioMetadata } from "../../../components/ScenarioPage";

export const generateMetadata = () => scenarioMetadata("brand-event");

export default function Page() {
  return <ScenarioPage id="brand-event" />;
}
