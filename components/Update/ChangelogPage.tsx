// components/Update/ChangelogPage.tsx

import { t } from "../../i18n";
import PageHeader from "../Layout/PageHeader";
import ChangelogComponent from "./ChangelogComponent";

/** La página con los cambios de todas las versiones. */
export default function ChangelogPage() {
    return (
        <main className="changelog-page">
            <PageHeader
                title="Changelog"
                subtitle={t("changelog.subtitle")}
            />

            <div className="changelog-page-workspace">
                <ChangelogComponent />
            </div>
        </main>
    );
}
