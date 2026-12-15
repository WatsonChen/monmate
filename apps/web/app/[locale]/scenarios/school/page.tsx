import { ScenarioPage, scenarioMetadata } from "../../../components/ScenarioPage";

export const generateMetadata = () => scenarioMetadata("school");

export default function Page() {
  return <ScenarioPage id="school" />;
}
