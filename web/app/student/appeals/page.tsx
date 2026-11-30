"use client";

/** ST-16 — Mes réclamations : suivi des contestations et arbitrages. */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DEMO_APPEALS, loadAppeals, type StudentAppeal } from "../../../lib/student";
import { useStudentResource } from "../_components/useStudentResource";
import {
  StBadge,
  StCard,
  StIcon,
  StNotice,
  StPageHead,
  StState,
} from "../_components/ui";

type Filter = "active" | "treated";

function toneFor(appeal: StudentAppeal): "warning" | "info" | "success" | "error" {
  if (appeal.status === "review") return "warning";
  if (appeal.status === "sent") return "info";
  return appeal.statusLabel === "Acceptée" ? "success" : "error";
}

export default function AppealsPage() {
  const { data, loading, notice } = useStudentResource<StudentAppeal[]>("/appeals", DEMO_APPEALS);
  const [local, setLocal] = useState<StudentAppeal[]>([]);
  const [filter, setFilter] = useState<Filter>("active");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setLocal(loadAppeals());
  }, []);

  const appeals = useMemo(() => {
    const all = data ?? [];
    return [...local.filter((item) => !all.some((existing) => existing.id === item.id)), ...all];
  }, [data, local]);

  const active = appeals.filter((appeal) => appeal.status !== "decided");
  const treated = appeals.filter((appeal) => appeal.status === "decided");
  const visible = filter === "active" ? active : treated;

  return (
    <>
      <StPageHead
        title="Réclamations"
        subtitle="Suivi transparent des contestations pédagogiques et arbitrage des notes."
        eyebrow="Espace étudiant"
        badge={<StAvatarLabel count={active.length} />}
      />

      <StNotice tone="info">{notice}</StNotice>

      <div className="st-chips" role="group" aria-label="Filtrer les réclamations">
        <button
          type="button"
          className={`st-chip ${filter === "active" ? "st-chip--active" : ""}`.trim()}
          onClick={() => setFilter("active")}
          aria-pressed={filter === "active"}
        >
          En cours <span className="st-chip__count">{active.length}</span>
        </button>
        <button
          type="button"
          className={`st-chip ${filter === "treated" ? "st-chip--active" : ""}`.trim()}
          onClick={() => setFilter("treated")}
          aria-pressed={filter === "treated"}
        >
          Traités <span className="st-chip__count">{treated.length}</span>
        </button>
      </div>

      {loading ? (
        <StState kind="loading" title="Chargement des réclamations..." />
      ) : visible.length === 0 ? (
        <StCard>
          <StState
            kind="empty"
            title={filter === "active" ? "Aucune réclamation en cours" : "Aucune réclamation traitée"}
            description="Vous pouvez contester une note depuis la page de résultats, pendant la période de recours."
          />
        </StCard>
      ) : (
        <div className="st-appeal-list" style={{ marginTop: "var(--spacing-16)" }}>
          {visible.map((appeal) => (
            <StCard className="st-appeal-card" key={appeal.id}>
              <div className="st-appeal-card__head">
                <span className="st-appeal-card__course">
                  <i className="st-grid-swatch st-grid-swatch--answered" /> {appeal.course}
                </span>
                <StBadge tone={toneFor(appeal)}>{appeal.statusLabel}</StBadge>
              </div>

              <h2 className="st-appeal-card__title">{appeal.question}</h2>
              <p className="st-appeal-card__excerpt">{appeal.excerpt}</p>

              <div className="st-steps">
                <div className="st-steps__bar">
                  {[1, 2, 3].map((step) => (
                    <i
                      key={step}
                      className={
                        step <= appeal.step
                          ? "st-steps__bar--done"
                          : step === appeal.step + 1
                            ? "st-steps__bar--active"
                            : ""
                      }
                    />
                  ))}
                </div>
                <div className="st-steps__labels">
                  <span className={appeal.step >= 1 ? "st-steps__label--done" : ""}>1. Déposée</span>
                  <span className={appeal.step >= 2 ? "st-steps__label--done" : appeal.step === 1 ? "st-steps__label--active" : ""}>2. Relecture</span>
                  <span className={appeal.step >= 3 ? "st-steps__label--done" : ""}>3. Décision</span>
                </div>
              </div>

              {expanded === appeal.id && (
                <StNotice tone={appeal.status === "decided" ? "success" : "info"}>
                  {appeal.decision ?? `Dossier transmis à ${appeal.evaluator}. Une notification vous sera envoyée après la décision.`}
                </StNotice>
              )}

              <div className="st-appeal-card__foot">
                <div className="st-appeal-card__meta">
                  <span><StIcon name="calendar" size={13} /> Envoyée le {appeal.submittedAt}</span>
                  <span><StIcon name="user" size={13} /> Évaluateur : {appeal.evaluator}</span>
                </div>
                <button
                  type="button"
                  className="st-button st-button--muted st-button--small"
                  onClick={() => setExpanded(expanded === appeal.id ? null : appeal.id)}
                >
                  Détails <StIcon name="chevronRight" size={14} />
                </button>
              </div>
            </StCard>
          ))}
        </div>
      )}

      <div className="st-deadline-card">
        <StIcon name="checkCircle" size={22} />
        <span>
          <strong>Délai moyen d&apos;arbitrage</strong><br />
          Les copies enseignantes répondent en moyenne sous 48 heures ouvrées.
        </span>
      </div>

      <div className="st-results-actions">
        <Link className="st-button st-button--primary" href="/student/appeals/new">
          <StIcon name="plus" size={16} /> Nouvelle réclamation
        </Link>
      </div>
    </>
  );
}

function StAvatarLabel({ count }: { count: number }) {
  return <StBadge tone="dark" dot>{count} requête(s) active(s)</StBadge>;
}
