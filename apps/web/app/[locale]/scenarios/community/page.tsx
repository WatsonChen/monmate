import { ScenarioPage, scenarioMetadata } from "../../../components/ScenarioPage";

export const generateMetadata = () => scenarioMetadata("community");

export default function Page() {
  return <ScenarioPage id="community" />;
}
