"use client";

import { useMemo, useState } from "react";
import { demoLogs, normalizeLogs, type SuperAuditLog } from "../../../lib/super-admin";
import { useSuperResource } from "../_components/useSuperResource";
import {
  SaBadge,
  SaCard,
  SaIcon,
  SaNotice,
  SaPageHead,
  SaState,
} from "../_components/ui";

type CategoryFilter = "all" | SuperAuditLog["category"];

/** SA-08 — Journal d'audit en lecture seule, horodatage immuable. */
export default function AuditPage() {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [period, setPeriod] = useState("all");

  const query = new URLSearchParams();
  if (category !== "all") query.set("action", category);
  if (period !== "all") query.set("from", period);
  const queryString = query.toString();
  const path = `/super/audit-logs${queryString !== "" ? `?${queryString}` : ""}`;

  const { data: logs, loading, notice, refresh } = useSuperResource(path, normalizeLogs, demoLogs);

  const list = logs ?? [];
  const governanceCount = list.filter((item) => item.category === "governance").length;
  const accessCount = list.filter((item) => item.category === "access").length;

  const visible = useMemo(() => list.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (period === "2024-11" && !item.date.toLocaleLowerCase("fr").includes("nov")) return false;
    if (period === "2024-10" && !item.date.toLocaleLowerCase("fr").includes("oct")) return false;
    return true;
  }), [list, category, period]);

  return (
    <div className="sa-page">
      <SaPageHead
        title="Journal d'audit"
        subtitle="Traçabilité des opérations d'infrastructure et de gouvernance."
        badge={<SaBadge tone="primary">JOURNAL</SaBadge>}
      />

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}

      <SaCard className="sa-hero sa-hero--audit">
        <div className="sa-hero__top">
          <span className="sa-eyebrow"><SaIcon name="shield" size={14} /> SUPERVISION MASTER</span>
          <SaBadge tone="success" dot>Actif</SaBadge>
        </div>
        <h1 className="sa-hero__title">Journal d&apos;Audit Système</h1>
        <p className="sa-hero__subtitle">{list.length} événements récents consignés • Horodatage immuable</p>
        <div className="sa-audit-protocol">
          <span className="sa-eyebrow"><SaIcon name="lock" size={13} /> PROTOCOLE DE CONFORMITÉ</span>
          <strong>« Lecture seule. Aucun contenu personnel. »</strong>
        </div>
        <p className="sa-hero__footer">Traçabilité des opérations d&apos;infrastructure et gouvernance multi-établissements.</p>
      </SaCard>

      <SaCard className="sa-filter-panel sa-filter-panel--visible">
        <div className="sa-filter-panel__head">
          <span className="sa-eyebrow"><SaIcon name="calendar" size={14} /> PÉRIODE ACTIVE</span>
          <select className="sa-select sa-select--compact" value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Période du journal">
            <option value="all">Toutes les périodes</option>
            <option value="2024-11">Novembre 2024</option>
            <option value="2024-10">Octobre 2024</option>
          </select>
        </div>
        <div className="sa-chips">
          <button type="button" className={`sa-chip ${category === "all" ? "sa-chip--active" : ""}`} onClick={() => setCategory("all")}>
            Tous ({list.length})
          </button>
          <button type="button" className={`sa-chip ${category === "governance" ? "sa-chip--active" : ""}`} onClick={() => setCategory("governance")}>
            Gouvernance ({governanceCount})
          </button>
          <button type="button" className={`sa-chip ${category === "access" ? "sa-chip--active" : ""}`} onClick={() => setCategory("access")}>
            Accès ({accessCount})
          </button>
        </div>
      </SaCard>

      <div className="sa-timeline-head">
        <h2 className="sa-eyebrow">CHRONOLOGIE DES TRACES D&apos;AUDIT</h2>
        <SaBadge tone="success" dot>Synchrono directe</SaBadge>
      </div>

      {loading ? (
        <SaState kind="loading" title="Chargement du journal" />
      ) : visible.length === 0 ? (
        <SaState kind="empty" title="Aucune trace" description="Aucun événement ne correspond à cette période ou à ce filtre." onRetry={refresh} />
      ) : (
        <div className="sa-audit-list">
          {visible.map((log) => (
            <SaCard className="sa-audit-entry" key={log.id}>
              <div className="sa-audit-entry__head">
                <span className="sa-audit-entry__icon"><SaIcon name={log.category === "access" ? "ban" : "shield"} size={19} /></span>
                <div>
                  <strong>{log.action}</strong>
                  <span><SaIcon name="building" size={12} /> {log.actor}</span>
                </div>
                <SaBadge tone={log.badge.includes("INVIT") ? "primary" : "error"}>{log.badge}</SaBadge>
              </div>
              <p className="sa-audit-entry__detail">{log.description}</p>
              <div className="sa-audit-entry__foot">
                <span><SaIcon name="clock" size={12} /> {log.date} • {log.time}</span>
                <span>ID : {log.id}</span>
              </div>
            </SaCard>
          ))}
        </div>
      )}

      <div className="sa-audit-seal">
        <SaIcon name="verify" size={17} />
        <div>
          <strong>Journal cryptographiquement signé • Conservation 1 an</strong>
          <p>Certificat SHA-256 scellé par l&apos;autorité racine Evalio Cloud</p>
        </div>
      </div>
    </div>
  );
}
