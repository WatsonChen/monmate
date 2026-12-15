import { ScenarioPage, scenarioMetadata } from "../../../components/ScenarioPage";

export const generateMetadata = () => scenarioMetadata("seminar");

export default function Page() {
  return <ScenarioPage id="seminar" />;
}
