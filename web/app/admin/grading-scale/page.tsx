"use client";

import { FormEvent, useState } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import {
  demoScale,
  mutateAdmin,
  normalizeScale,
  updateAdminState,
  type BandTone,
  type ScaleBand,
} from "../../../lib/admin";
import { useAdminResource } from "../_components/useAdminResource";
import { AdBadge, AdCard, AdHero, AdIcon, AdNotice, AdState, type AdBadgeTone } from "../_components/ui";

const TONE_BADGE: Record<BandTone, AdBadgeTone> = {
  excellent: "success",
  good: "success",
  pass: "neutral",
  fail: "error",
};

/** AD-06 — Barème officiel : paliers, seuils et mentions. */
export default function GradingScalePage() {
  const { data: bands, loading, notice } = useAdminResource("/admin/grading-scale", normalizeScale, demoScale);
  const [draft, setDraft] = useState<ScaleBand[] | null>(null);
  const [reference, setReference] = useState<"20" | "lmd">("20");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  if (loading || bands === null) {
    return <AdState kind="loading" title="Chargement du barème" description="Lecture des paliers et des seuils de réussite..." />;
  }

  const rows = draft ?? bands;

  function update(id: string, patch: Partial<ScaleBand>) {
    setDraft(rows.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    setSaved(false);
    setError("");
  }

  function addBand() {
    const nextMin = rows.length === 0 ? 0 : Math.max(...rows.map((item) => item.min)) + 1;
    const band: ScaleBand = {
      id: `band-${Date.now().toString().slice(-6)}`,
      min: Math.min(nextMin, 20),
      grade: "?",
      result: "Réussi",
      mention: "Nouvelle mention",
      tone: "pass",
    };
    setDraft([...rows, band]);
    setSaved(false);
  }

  function removeBand(id: string) {
    setDraft(rows.filter((item) => item.id !== id));
    setSaved(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rows.length === 0) {
      setError("Ajoutez au moins un palier avant d'enregistrer le barème.");
      return;
    }
    if (rows.some((item) => !Number.isFinite(item.min) || item.min < 0 || item.min > 20)) {
      setError("Chaque note minimale doit être comprise entre 0 et 20.");
      return;
    }
    if (rows.some((item) => item.grade.trim() === "")) {
      setError("Chaque palier doit porter une lettre ou un code.");
      return;
    }
    const unique = new Set(rows.map((item) => item.min));
    if (unique.size !== rows.length) {
      setError("Les notes minimales doivent être distinctes.");
      return;
    }

    setPending(true);
    setError("");
    const ordered = [...rows].sort((a, b) => b.min - a.min);
    const result = await mutateAdmin<ScaleBand[]>(
      "/admin/grading-scale",
      { method: "PUT", body: JSON.stringify({ reference: reference === "20" ? "20" : "LMD", bands: ordered }) },
      () => {
        updateAdminState((state) => ({ ...state, scale: ordered }));
        return ordered;
      },
      (raw) => normalizeScale(raw),
    );
    setPending(false);
    setDraft(ordered);
    setSaved(true);
    if (result.source === "demo") {
      setError("API indisponible : barème enregistré en mode démonstration.");
    }
  }

  return (
    <div className="ad-page">
      <AdHero
        eyebrow="ACADÉMIE & ÉVALUATIONS"
        title="Configuration du barème officiel"
        subtitle="Définissez les paliers minimaux, codes lettres et mentions officielles pour l'harmonisation académique."
        badge={<AdBadge tone="primary" dot>Actif</AdBadge>}
        icon="sliders"
      />

      {notice !== "" && <AdNotice>Données de démonstration — {notice}</AdNotice>}

      <AdCard className="ad-section-card">
        <div className="ad-section-head">
          <div className="ad-section-head__main">
            <span className="ad-eyebrow">SYSTÈME DE RÉFÉRENCE</span>
          </div>
          <AdBadge tone="warning">Personnalisé</AdBadge>
        </div>
        <div className="ad-segmented" role="group" aria-label="Système de référence">
          <button
            type="button"
            className={`ad-segmented__item ${reference === "20" ? "ad-segmented__item--active" : ""}`.trim()}
            onClick={() => setReference("20")}
            aria-pressed={reference === "20"}
          >
            <AdIcon name="chart" size={15} /> Échelle sur 20
          </button>
          <button
            type="button"
            className={`ad-segmented__item ${reference === "lmd" ? "ad-segmented__item--active" : ""}`.trim()}
            onClick={() => setReference("lmd")}
            aria-pressed={reference === "lmd"}
          >
            <AdIcon name="book" size={15} /> Système LMD
          </button>
        </div>
      </AdCard>

      <form onSubmit={onSubmit}>
        <div className="ad-section-head">
          <div className="ad-section-head__main">
            <span className="ad-eyebrow">PALIERS & SEUILS</span>
            <h2 className="ad-section-title">{rows.length} seuils configurés</h2>
          </div>
          <span className="ad-hint"><AdIcon name="drag" size={14} /> Glisser pour ordonner</span>
        </div>

        {error !== "" && <AdNotice tone="error">{error}</AdNotice>}
        {saved && <AdNotice tone="success">Barème enregistré avec succès.</AdNotice>}

        <div className="ad-stack">
          {rows.map((band) => (
            <AdCard className="ad-band-card" key={band.id}>
              <div className="ad-band-card__top">
                <span className="ad-band-card__drag" aria-hidden="true"><AdIcon name="drag" size={17} /></span>
                <label className="ad-band-card__min">
                  <span>NOTE MIN.</span>
                  <span className="ad-band-card__min-control">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      step={1}
                      value={band.min}
                      onChange={(event) => update(band.id, { min: Number(event.target.value) })}
                      aria-label={`Note minimale pour ${band.grade}`}
                    />
                    <small>/20</small>
                  </span>
                </label>
                <input
                  className="ad-band-card__grade"
                  value={band.grade}
                  onChange={(event) => update(band.id, { grade: event.target.value })}
                  aria-label={`Lettre du palier ${band.grade}`}
                  maxLength={3}
                />
                <div className="ad-band-card__outcome">
                  <AdBadge tone={band.result === "Échec" ? "error" : "success"}>{band.result}</AdBadge>
                  <AdBadge tone={TONE_BADGE[band.tone]}>{band.mention}</AdBadge>
                </div>
                <div className="ad-band-card__tools">
                  <button type="button" className="ad-icon-button" onClick={() => update(band.id, { tone: band.tone === "fail" ? "pass" : "fail", result: band.tone === "fail" ? "Réussi" : "Échec" })} aria-label={`Basculer le résultat du palier ${band.grade}`}>
                    <AdIcon name="edit" size={15} />
                  </button>
                  <button type="button" className="ad-icon-button ad-icon-button--danger" onClick={() => setPendingDelete(band.id)} aria-label={`Supprimer le palier ${band.grade}`}>
                    <AdIcon name="trash" size={15} />
                  </button>
                </div>
              </div>
              <label className="ad-band-card__mention">
                <span>Mention officielle :</span>
                <input
                  value={band.mention}
                  onChange={(event) => update(band.id, { mention: event.target.value })}
                  aria-label={`Mention officielle du palier ${band.grade}`}
                />
              </label>
            </AdCard>
          ))}
        </div>

        <button type="button" className="ad-button ad-button--muted ad-button--wide ad-add-band" onClick={addBand}>
          <AdIcon name="plus" size={17} /> Ajouter un seuil
        </button>

        <AdCard className="ad-info-card">
          <span className="ad-info-card__icon"><AdIcon name="sync" size={19} /></span>
          <div>
            <strong>Synchronisation automatique</strong>
            <p>La mise à jour de cette grille recalcule instantanément les moyennes semestrielles et les bordereaux enseignants rattachés.</p>
          </div>
        </AdCard>

        <button className="ad-button ad-button--primary ad-button--wide ad-save-button" type="submit" disabled={pending}>
          <AdIcon name="check" size={18} /> {pending ? "Enregistrement..." : "Enregistrer le barème"}
        </button>
      </form>

      <p className="ad-footnote">Dernière modification : Aujourd&apos;hui à 11h42 par Direction Académique</p>
    </div>
  );
}
