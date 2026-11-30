"use client";

import { useState } from "react";
import {
  demoSheets,
  mutateAdmin,
  normalizeSheets,
  updateAdminState,
  type GradeSheet,
  type SheetStatus,
} from "../../../lib/admin";
import { useAdminResource } from "../_components/useAdminResource";
import { AdBadge, AdCard, AdHero, AdIcon, AdNotice, AdState, type AdBadgeTone } from "../_components/ui";

type Filter = "all" | "new" | "archived" | "read";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "Tous" },
  { value: "new", label: "Nouveaux" },
  { value: "archived", label: "Archivés / Lus" },
  { value: "read", label: "Lus" },
];

const STATUS_LABEL: Record<SheetStatus, string> = {
  new: "Nouveau",
  read: "Lu",
  archived: "Archivé",
};

const STATUS_TONE: Record<SheetStatus, AdBadgeTone> = {
  new: "success",
  read: "neutral",
  archived: "warning",
};

/** AD-07 — Relevés reçus des enseignants, versions et transmission. */
export default function GradeSheetsPage() {
  const { data: sheets, loading, notice, refresh } = useAdminResource("/admin/grade-sheets", normalizeSheets, demoSheets);
  const [filter, setFilter] = useState<Filter>("all");
  const [opened, setOpened] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState("");

  if (loading || sheets === null) {
    return <AdState kind="loading" title="Chargement des relevés" description="Lecture des versions transmises par les enseignants..." />;
  }

  const nouveaux = sheets.filter((item) => item.status === "new");
  const taux = sheets.length === 0 ? 0 : Math.round(sheets.reduce((total, item) => total + item.collectionRate, 0) / sheets.length);

  async function markAsRead(sheet: GradeSheet) {
    setBusy(sheet.id);
    const result = await mutateAdmin<GradeSheet>(
      `/grade-sheets/${sheet.id}/review`,
      { method: "PUT", body: JSON.stringify({ status: "read" }) },
      () => {
        const updated: GradeSheet = { ...sheet, status: "read" };
        updateAdminState((state) => ({
          ...state,
          sheets: state.sheets.map((item) => (item.id === sheet.id ? updated : item)),
        }));
        return updated;
      },
    );
    setBusy("");
    refresh();
    setFeedback(`Relevé ${sheet.courseCode} marqué comme lu (${result.source === "api" ? "API" : "mode démonstration"}).`);
  }

  function downloadSummary(sheet: GradeSheet) {
    const lines = [
      `Evalio — Relevé ${sheet.courseCode} (${sheet.version})`,
      `${sheet.title} — ${sheet.level}`,
      `Enseignant : ${sheet.teacher || "—"}`,
      `Transmission : ${sheet.date || "—"}`,
      `Validation : ${sheet.validation || "—"}`,
      `Versions : ${sheet.versions.map((item) => `${item.version} (${item.date})`).join(", ") || "—"}`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `evalio-releve-${sheet.courseCode}-${sheet.version}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback(`Récapitulatif du relevé ${sheet.courseCode} téléchargé (sans notes individuelles).`);
  }

  const visible = sheets.filter((item) => {
    if (filter === "all") return true;
    if (filter === "archived") return item.status === "archived" || item.status === "read";
    return item.status === filter;
  });

  return (
    <div className="ad-page">
      <AdHero
        eyebrow="CONTRÔLE ACADÉMIQUE"
        title={`${nouveaux.length} Relevé${nouveaux.length > 1 ? "s" : ""}`}
        subtitle="En attente de vérification"
        badge={<AdBadge tone="primary" dot>Direct</AdBadge>}
        icon="fileText"
      >
        <div className="ad-sheet-progress">
          <div>
            <strong>{taux}%</strong>
            <span>Taux</span>
            <small>Collecte S1</small>
          </div>
          <div className="ad-progress-track"><span style={{ width: `${taux}%` }} /></div>
        </div>
      </AdHero>

      {notice !== "" && <AdNotice>Données de démonstration — {notice}</AdNotice>}
      {feedback !== "" && <AdNotice tone="success">{feedback}</AdNotice>}

      <div className="ad-chips" role="group" aria-label="Filtrer les relevés">
        {FILTERS.map((item) => {
          const count = item.value === "new" ? nouveaux.length : undefined;
          return (
            <button
              key={item.value}
              type="button"
              className={`ad-chip ${filter === item.value ? "ad-chip--active" : ""}`.trim()}
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
            >
              {item.label}
              {count !== undefined && <span className="ad-chip__count">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="ad-stack">
        {visible.map((sheet) => (
          <AdCard className="ad-sheet-card" key={sheet.id}>
            <div className="ad-sheet-card__head">
              <span className="ad-sheet-card__avatar">{sheet.courseCode.slice(0, 2)}</span>
              <div className="ad-sheet-card__identity">
                <strong>
                  {sheet.courseCode} <small>{sheet.version}</small>
                </strong>
                <span>{sheet.title} • {sheet.level}</span>
              </div>
              <AdBadge tone={STATUS_TONE[sheet.status]} dot={sheet.status === "new"}>{STATUS_LABEL[sheet.status].toUpperCase()}</AdBadge>
            </div>

            <div className="ad-sheet-card__meta">
              <span><AdIcon name="calendar" size={13} /> {sheet.date || "Date inconnue"}</span>
              <span><AdIcon name="user" size={13} /> {sheet.teacher || "Enseignant non renseigné"}</span>
            </div>
            {sheet.validation !== "" && (
              <span className="ad-sheet-card__validation"><AdIcon name="checkCircle" size={13} /> {sheet.validation}</span>
            )}

            <div className="ad-sheet-card__actions">
              <button
                type="button"
                className="ad-button ad-button--primary"
                onClick={() => setOpened(opened === sheet.id ? "" : sheet.id)}
                aria-expanded={opened === sheet.id}
              >
                <AdIcon name={sheet.status === "new" ? "eye" : "fileText"} size={16} />
                {sheet.status === "new" ? "Examiner les notes" : "Consulter le relevé"}
              </button>
              <button type="button" className="ad-icon-button" onClick={() => downloadSummary(sheet)} aria-label={`Télécharger le récapitulatif ${sheet.courseCode}`}>
                <AdIcon name="download" size={16} />
              </button>
              <button
                type="button"
                className="ad-icon-button ad-icon-button--success"
                onClick={() => void markAsRead(sheet)}
                disabled={busy === sheet.id || sheet.status === "read"}
                aria-label={`Marquer ${sheet.courseCode} comme lu`}
              >
                <AdIcon name="check" size={16} />
              </button>
            </div>

            {opened === sheet.id && (
              <div className="ad-versions">
                <div className="ad-section-head">
                  <div className="ad-section-head__main">
                    <span className="ad-eyebrow">VERSIONS TRANSMISES</span>
                    <h3 className="ad-section-title">{sheet.versions.length} version{sheet.versions.length > 1 ? "s" : ""}</h3>
                  </div>
                </div>
                {sheet.versions.map((version) => (
                  <div className="ad-version-row" key={`${sheet.id}-${version.version}`}>
                    <span className="ad-version-row__badge"><AdIcon name="fileText" size={14} /> {version.version}</span>
                    <span className="ad-version-row__body">
                      <strong>{version.state || "Version transmise"}</strong>
                      <small>{version.date || "—"} • {version.author || sheet.teacher}</small>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdCard>
        ))}
        {visible.length === 0 && (
          <AdState kind="empty" title="Aucun relevé" description="Aucun relevé ne correspond à ce filtre." />
        )}
      </div>

      <AdCard className="ad-info-card">
        <span className="ad-info-card__icon"><AdIcon name="sync" size={19} /></span>
        <div>
          <strong>Harmonisation en cours</strong>
          <p>Les relevés validés sont synchronisés avec le relevé officiel du jury.</p>
        </div>
      </AdCard>
    </div>
  );
}
