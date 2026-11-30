"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  demoProgrammes,
  mutateAdmin,
  normalizeClass,
  updateAdminState,
  type AdminClass,
} from "../../../../lib/admin";
import { adminHref, useAdminDemo } from "../../_components/shell";
import { AdBadge, AdCard, AdField, AdHero, AdIcon, AdNotice } from "../../_components/ui";

/** AD-03 — Création d'une classe (extrait de la frame « Détail Classe »). */
export default function NewClassPage() {
  const router = useRouter();
  const demo = useAdminDemo();
  const [name, setName] = useState("L3 Informatique 2026");
  const [programme, setProgramme] = useState("Informatique");
  const [cohort, setCohort] = useState("2026");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [programmeNames, setProgrammeNames] = useState<string[]>([]);

  useEffect(() => {
    setProgrammeNames(demoProgrammes().map((item) => item.name));
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "" || programme.trim() === "" || cohort.trim() === "") {
      setError("Le nom, la filière et la promotion sont obligatoires.");
      return;
    }
    setPending(true);
    setError("");

    const created: AdminClass = {
      id: `class-${Date.now().toString().slice(-8)}`,
      name: name.trim(),
      programme: programme.trim(),
      cohort: cohort.trim(),
      students: 0,
      mainTeacher: "",
    };

    const result = await mutateAdmin<AdminClass>(
      "/admin/classes",
      {
        method: "POST",
        body: JSON.stringify({
          name: created.name,
          programme: created.programme,
          cohort: created.cohort,
        }),
      },
      () => {
        updateAdminState((state) => ({ ...state, classes: [...state.classes, created] }));
        return created;
      },
      (raw) => normalizeClass(raw),
    );

    setPending(false);
    const suffix = `${demo ? "&demo=1" : ""}${result.source === "demo" ? "&local=1" : ""}`;
    router.push(`/admin/structure?tab=classes&created=1${suffix}`);
  }

  return (
    <div className="ad-page ad-page--form">
      <Link className="ad-back-link" href={adminHref("/admin/structure?tab=classes", demo)}>
        <AdIcon name="arrowLeft" size={16} /> Retour à la structure
      </Link>

      <AdHero
        eyebrow="APERÇU DE LA CLASSE"
        title={name.trim() || "Nouvelle classe"}
        subtitle="Définissez la filière et la promotion rattachées à cette classe."
        icon="group"
      >
        <div className="ad-hero__tags">
          <AdBadge tone="success">{programme || "Filière"}</AdBadge>
          <AdBadge tone="dark">Promo {cohort || "—"}</AdBadge>
        </div>
      </AdHero>

      {error !== "" && <AdNotice tone="error">{error}</AdNotice>}

      <AdCard className="ad-form-card">
        <form onSubmit={onSubmit}>
          <AdField label="Nom" htmlFor="class-name" icon="book">
            <input
              className="ad-input"
              id="class-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </AdField>

          <AdField label="Filière" htmlFor="class-programme" icon="structure">
            <input
              className="ad-input"
              id="class-programme"
              list="admin-programmes"
              value={programme}
              onChange={(event) => setProgramme(event.target.value)}
              required
            />
            <datalist id="admin-programmes">
              {programmeNames.map((item) => <option key={item} value={item} />)}
            </datalist>
          </AdField>

          <AdField label="Promotion" htmlFor="class-cohort" icon="calendar">
            <input
              className="ad-input"
              id="class-cohort"
              value={cohort}
              onChange={(event) => setCohort(event.target.value)}
              required
            />
          </AdField>

          <button className="ad-button ad-button--primary ad-button--wide" type="submit" disabled={pending}>
            <AdIcon name="checkCircle" size={18} />
            {pending ? "Enregistrement..." : "Enregistrer"}
          </button>
        </form>
      </AdCard>

      <AdCard className="ad-info-card">
        <span className="ad-info-card__icon"><AdIcon name="info" size={19} /></span>
        <div>
          <strong>Affectation ultérieure</strong>
          <p>Les enseignants pourront être rattachés à cette classe depuis l&apos;écran « Enseignants ».</p>
        </div>
      </AdCard>
    </div>
  );
}
