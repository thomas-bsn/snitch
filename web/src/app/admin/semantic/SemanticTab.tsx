import { useI18n } from "../../i18n";
import { AdminPage } from "../AdminPage";
import { SemanticSettings } from "./SemanticSettings";

export function SemanticTab() {
  const { t } = useI18n();
  return (
    <AdminPage
      title={t("admin.screens.semantic")}
      lead={t("setup.semantic.lead")}
    >
      <SemanticSettings />
    </AdminPage>
  );
}
