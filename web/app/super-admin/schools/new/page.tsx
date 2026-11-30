"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  makeDemoLog,
  mutateSuper,
  normalizeSchool,
  updateDemoState,
  type SchoolType,
  type SuperSchool,
} from "../../../../lib/super-admin";
import { SaBadge, SaCard, SaField, SaIcon, SaNotice } from "../../_components/ui";

const TYPES: Array<{ value: SchoolType; label: string; icon: "building" | "bank" | "database" }> = [
  { value: "collège", label: "Collège", icon: "building" },
  { value: "lycée", label: "Lycée", icon: "bank" },
  { value: "supérieur", label: "Supérieur", icon: "database" },
];

/** SA-03 — Création d'un établissement et invitation de son administrateur. */
export default function NewSchoolPage() {
  const router = useRouter();
  const [name, setName] = useState("Institut Horizon");
  const [code, setCode] = useState("IH-2025");
  const [type, setType] = useState<SchoolType>("lycée");
  const [adminEmail, setAdminEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "" || code.trim() === "") {
      setError("Le nom et l'identifiant de l'établissement sont obligatoires.");
      return;
    }
    setPending(true);
    setError("");

    const slug = code.trim().toLocaleLowerCase("fr").replace(/[^a-z0-9]+/g, "-");
    const newId = `school-${slug}-${Date.now().toString().slice(-4)}`;
    const result = await mutateSuper<SuperSchool>(
      "/super/schools",
      {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), code: code.trim(), type, adminEmail: adminEmail.trim() }),
      },
      () => {
        const created: SuperSchool = {
          id: newId,
          name: name.trim(),
          rne: code.trim(),
          city: "—",
          type,
          status: "active",
          teachers: 0,
          students: 0,
          courses: 0,
          adminName: adminEmail.trim() !== "" ? "Administrateur invité" : "À désigner",
          adminEmail: adminEmail.trim(),
          adminRole: "Administrateur d'établissement",
          adminLastSeen: "Invitation en attente",
          sso: true,
          gradingScale: "Standard national français",
          quotaUsed: 1,
          quotaTotal: 3,
        };
        updateDemoState((state) => ({
          ...state,
          schools: [...state.schools, created],
          logs: [
            makeDemoLog("Création Établissement", "CRÉATION", created.name, `Établissement enregistré • ${created.rne}`),
            ...state.logs,
          ],
        }));
        return created;
      },
      (raw) => normalizeSchool(raw),
    );

    setPending(false);
    const localFlag = result.source === "demo" ? "&local=1" : "";
    router.push(`/super-admin/schools/${result.value.id}?created=1${localFlag}`);
  }

  return (
    <div className="sa-page sa-page--form">
      <Link className="sa-back-link" href="/super-admin/schools">
        <SaIcon name="arrowLeft" size={16} /> Retour au parc d&apos;écoles
      </Link>

      <SaCard className="sa-form-intro">
        <span className="sa-form-intro__icon"><SaIcon name="bank" size={22} /></span>
        <div>
          <span className="sa-eyebrow">CONFIGURATION INITIALE</span>
          <p>Enregistrement d&apos;un nouvel établissement sur la plateforme Evalio.</p>
        </div>
      </SaCard>

      {error !== "" && <SaNotice tone="error">{error}</SaNotice>}

      <SaCard className="sa-form-card">
        <form onSubmit={onSubmit}>
          <SaField label="Nom de l'école" htmlFor="school-name" icon="building">
            <input
              className="sa-input"
              id="school-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </SaField>

          <SaField
            label="Identifiant / Code établissement"
            htmlFor="school-code"
            icon="fileText"
            hint={<SaBadge tone="primary">UNIQUE</SaBadge>}
          >
            <input
              className="sa-input"
              id="school-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
            />
          </SaField>

          <div className="sa-field">
            <div className="sa-field__label"><label>Type d&apos;établissement</label></div>
            <div className="sa-segmented" role="group" aria-label="Type d'établissement">
              {TYPES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`sa-segmented__item ${type === item.value ? "sa-segmented__item--active" : ""}`.trim()}
                  onClick={() => setType(item.value)}
                  aria-pressed={type === item.value}
                >
                  <SaIcon name={item.icon} size={15} /> {item.label}
                </button>
              ))}
            </div>
          </div>

          <SaField label="E-mail administrateur" htmlFor="school-email" icon="mail" optional>
            <input
              className="sa-input"
              id="school-email"
              type="email"
              placeholder="admin.contact@institut-horizon.edu"
              value={adminEmail}
              onChange={(event) => setAdminEmail(event.target.value)}
            />
          </SaField>

          <button className="sa-button sa-button--primary sa-button--wide" type="submit" disabled={pending}>
            <SaIcon name="checkCircle" size={18} />
            {pending ? "Création..." : "Créer l'école"}
          </button>
        </form>
      </SaCard>

      <SaCard className="sa-info-card sa-info-card--success">
        <span className="sa-info-card__icon"><SaIcon name="mail" size={19} /></span>
        <div>
          <strong>Une invitation sera envoyée</strong>
          <p>
            L&apos;administrateur désigné recevra un lien sécurisé pour initialiser
            son compte et configurer les barèmes de l&apos;école.
          </p>
        </div>
      </SaCard>
    </div>
  );
}
