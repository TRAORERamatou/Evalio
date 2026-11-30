"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_LIVE,
  demoLive,
  fetchTeacherExtra,
  mutateTeacherExtra,
  normalizeLive,
  saveDemoLive,
  type LiveState,
  type TeacherExtraResult,
} from "../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader, QrCode } from "../../_components/TeacherExtras";

export default function LiveLobbyPage() {
  const router = useRouter();
  const [result, setResult] = useState<TeacherExtraResult<LiveState> | null>(null);
  const [copied, setCopied] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  const load = useCallback(() => {
    setResult(null);
    const query = new URLSearchParams(window.location.search);
    const sessionId = query.get("session") || DEFAULT_LIVE.sessionId;
    fetchTeacherExtra<LiveState>(
      `/live-sessions/${sessionId}`,
      normalizeLive,
      () => ({ ...demoLive(), sessionId }),
    ).then(setResult);
  }, []);

  useEffect(load, [load]);

  const live = result?.value;
  const visibleParticipants = live ? (showAll ? live.participants : live.participants.slice(0, 4)) : [];
  const shareHref = live ? `/join?pin=${live.pin.replace(/\s/g, "")}` : "/join";

  function update(change: (current: LiveState) => LiveState) {
    setResult((current) => (current ? { ...current, value: change(current.value) } : current));
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setCopied("Copie indisponible sur ce navigateur");
    }
  }

  async function start() {
    if (!live || starting) return;
    setStarting(true);
    try {
      await mutateTeacherExtra(
        `/live-sessions/${live.sessionId}/start`,
        { method: "POST" },
        () => {
          saveDemoLive(live);
          return live;
        },
      );
      router.push(`/teachers/live/question?session=${live.sessionId}`);
    } catch {
      setStarting(false);
      router.push(`/teachers/live/question?session=${live.sessionId}`);
    }
  }

  return (
    <section>
      <LiveHeader />

      <DemoNotice notice={result?.notice ?? ""} />
      {copied !== "" && <p className="teacher-alert teacher-alert--success" role="status">{copied}</p>}

      {result === null && <div className="teacher-state">Chargement de la session...</div>}

      {live && (
        <>
          <div className="te-live-panel">
            <span className="te-live-panel__status"><span className="te-dot" /> En attente des étudiants...</span>
            <p className="te-pin-label">Code PIN de la session</p>
            <div className="te-pin">
              <span>{live.pin}</span>
              <button
                className="te-icon-button"
                type="button"
                onClick={() => copy(live.pin, "Code PIN copié.")}
                aria-label="Copier le code PIN"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
                </svg>
              </button>
            </div>
            <p className="te-banner__note" style={{ textAlign: "center" }}>
              Rejoindre sur <strong>evalio.live</strong> ou scanner le QR code
            </p>
            <div className="te-qr-card">
              <QrCode value={live.pin} />
              <div className="te-qr-card__text">
                <strong>QR code d&apos;accès rapide</strong>
                <span>Présentez l&apos;écran pour un scan.</span>
              </div>
              <button className="teacher-button teacher-button--small" type="button" onClick={() => setSettingsOpen(!settingsOpen)}>
                {settingsOpen ? "Réduire" : "Agrandir"}
              </button>
            </div>
            {settingsOpen && (
              <div className="te-settings-grid">
                <div className="te-setting">
                  <span>PIN : {live.pin}</span>
                  <strong>Code de connexion</strong>
                </div>
                <div className="te-setting">
                  <span>Valable jusqu&apos;à la fin du quiz</span>
                  <strong>Session {live.sessionId}</strong>
                </div>
                <div className="te-setting">
                  <span>Partage autorisé</span>
                  <strong>Lien + QR code</strong>
                </div>
              </div>
            )}
          </div>

          <div className="teacher-card">
            <div className="te-connections">
              <span className="te-connections"><strong>Participants</strong></span>
              <span className="teacher-badge teacher-badge--success">
                <span className="te-dot" /> Direct synchronisé
              </span>
            </div>
            <div className="te-progress">
              <span className="te-progress__fill" style={{ width: `${(live.connectedCount / Math.max(live.totalCount, 1)) * 100}%` }} />
            </div>
            <p className="teacher-meta">
              {live.connectedCount} / {live.totalCount} · {Math.round((live.connectedCount / Math.max(live.totalCount, 1)) * 100)} % de la promotion connectée.
              Le test peut débuter dès que vous le souhaitez.
            </p>

            <ul className="teacher-list" style={{ marginTop: "var(--spacing-12)" }}>
              {visibleParticipants.map((participant, index) => (
                <li className="te-participant" key={participant.id}>
                  <span className={`te-avatar ${index % 2 === 0 ? "" : "te-avatar--wide"}`} aria-hidden="true">
                    {participant.initials}
                  </span>
                  <div>
                    <span className="te-participant__name">
                      {participant.name}
                      {participant.id === "amina" && <span className="te-new-tag">Nouveau</span>}
                    </span>
                    <span className="te-participant__status">{participant.status}</span>
                  </div>
                  {participant.id === "amina" ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="m13 2-9 12h7l-1 8 9-12h-7z" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" />
                    </svg>
                  )}
                </li>
              ))}
            </ul>

            {!showAll && (
              <div className="te-avatar-stack" style={{ marginTop: "var(--spacing-12)" }}>
                <span className="te-avatar te-avatar--wide" aria-hidden="true">AM</span>
                <span className="te-avatar te-avatar--wide" aria-hidden="true">SL</span>
                <span className="te-avatar te-avatar--wide" aria-hidden="true">SC</span>
                <button className="te-chip" type="button" onClick={() => setShowAll(true)}>+26 Voir la liste (31)</button>
              </div>
            )}
            {showAll && (
              <button className="te-chip" type="button" onClick={() => setShowAll(false)}>
                Réduire la liste
              </button>
            )}
          </div>

          <div className="teacher-card">
            <div className="te-toolbar">
              <strong>Paramètres de la session</strong>
              <span className="teacher-badge">Session BLOC</span>
            </div>
            <div className="te-settings-grid">
              <div className="te-setting">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />
                </svg>
                <strong>10</strong>
                <span>Questions</span>
              </div>
              <div className="te-setting">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" />
                </svg>
                <strong>{live.timePerQuestion}s</strong>
                <span>Par question</span>
              </div>
              <div className="te-setting">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
                </svg>
                <strong>{live.agilityPoints ? "Actif" : "Inactif"}</strong>
                <span>Points agilité</span>
              </div>
            </div>
            {settingsOpen && (
              <div className="teacher-actions" style={{ marginTop: "var(--spacing-12)" }}>
                <button
                  className="teacher-button teacher-button--small"
                  type="button"
                  onClick={() => update((current) => ({ ...current, timePerQuestion: Math.max(10, current.timePerQuestion - 5) }))}
                >
                  − 5 s / question
                </button>
                <button
                  className="teacher-button teacher-button--small"
                  type="button"
                  onClick={() => update((current) => ({ ...current, timePerQuestion: current.timePerQuestion + 5 }))}
                >
                  + 5 s / question
                </button>
                <button
                  className="teacher-button teacher-button--small"
                  type="button"
                  onClick={() => {
                    const next = { ...live, agilityPoints: !live.agilityPoints, timePerQuestion: live.timePerQuestion };
                    saveDemoLive(next);
                    update(() => next);
                  }}
                >
                  Points agilité : {live.agilityPoints ? "actifs" : "inactifs"}
                </button>
              </div>
            )}
          </div>

          <button
            className="teacher-button teacher-button--primary te-button-block"
            type="button"
            onClick={start}
            disabled={starting}
          >
            {starting ? "Démarrage..." : "Démarrer la session"}
            <span className="teacher-badge teacher-badge--success">Live</span>
          </button>
          <div className="te-live-actions">
            <button className="teacher-button" type="button" onClick={() => copy(`${window.location.origin}${shareHref}`, "Lien de session copié.")}>
              Partager le lien
            </button>
            <button className="teacher-button" type="button" onClick={() => setSettingsOpen(!settingsOpen)}>
              Ajuster le direct
            </button>
          </div>
        </>
      )}
    </section>
  );
}
