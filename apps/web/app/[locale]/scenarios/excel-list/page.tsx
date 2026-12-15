import { ScenarioPage, scenarioMetadata } from "../../../components/ScenarioPage";

export const generateMetadata = () => scenarioMetadata("excel-list");

export default function Page() {
  return <ScenarioPage id="excel-list" />;
}
