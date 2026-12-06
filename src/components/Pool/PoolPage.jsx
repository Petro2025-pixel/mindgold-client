import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { apiFetch } from "../../api/client";
import { Breadcrumb } from "../Breadcrumb/Breadcrumb";
import "./Pool.css";

/**
 * PoolPage component allows authenticated users to submit new dictionary entries.
 * Dynamically adjusts the relation form based on the selected domain (natural vs programming).
 *
 * @component
 * @returns {JSX.Element} The rendered Pool page.
 */
export default function PoolPage() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [form, setForm] = useState({
    domain: "natural",
    lang: "de",
    term: "",
    translationUk: "",
    gender: "",
    category: "general",
    // For natural language
    synonymTarget: "",
    // For programming
    equivalentTarget: "",
    equivalentLang: "js",
    equivalentType: "EQUIVALENT_IN",
  });

  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="pool-page">
        <div className="pool-status error">
          {t("pool.authRequired", "Please sign in to submit new terms.")}
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    setIsSubmitting(true);

    // Construct relations based on the domain
    let relations = [];
    if (form.domain === "natural" && form.synonymTarget.trim()) {
      relations.push({ type: "SYNONYM", target: form.synonymTarget.trim() });
    } else if (form.domain === "programming" && form.equivalentTarget.trim()) {
      relations.push({
        type: form.equivalentType,
        target: form.equivalentTarget.trim(),
        targetLang: form.equivalentLang,
      });
    }

    const payload = {
      domain: form.domain,
      lang: form.lang,
      term: form.term,
      category: form.category || "general",
      translation: form.translationUk ? { uk: form.translationUk } : {},
      relations: relations,
      gender: form.gender || null,
    };

    try {
      const res = await apiFetch("/submissions", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Server error");
      }
      const data = await res.json();
      setStatus({
        type: "success",
        text: "Success", // fallback
        term: form.term,
        id: data.id,
      });

      // Reset form fields
      setForm({
        ...form,
        term: "",
        translationUk: "",
        gender: "",
        synonymTarget: "",
        equivalentTarget: "",
      });
    } catch (err) {
      setStatus({
        type: "error",
        text: err.message || t("pool.errorMsg", "Failed to submit."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pool-page">
      {/* <Breadcrumb
        items={[{ label: t("menu.pool.title", "Pool"), to: "/pool" }]}
      /> */}

      <header className="pool-header">
        <h1 className="pool-title">
          📚 {t("pool.title", "Contribution Pool")}
        </h1>
        <p className="pool-subtitle">
          {t(
            "pool.subtitle",
            "Add a new term or concept. It will be reviewed by an admin.",
          )}
        </p>
      </header>

      <div className="pool-card-container">
        <form className="pool-form" onSubmit={handleSubmit}>
          {/* Domain Selection */}
          <div className="pool-form-row">
            <div className="pool-form-group">
              <label>{t("pool.domain", "Domain")}</label>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
              >
                <option value="natural">
                  {t("pool.domainNatural", "Natural Language")}
                </option>
                <option value="programming">
                  {t("pool.domainProg", "Programming")}
                </option>
              </select>
            </div>

            {/* Language Selection */}
            <div className="pool-form-group">
              <label>{t("pool.lang", "Language")}</label>
              <select
                value={form.lang}
                onChange={(e) => setForm({ ...form, lang: e.target.value })}
              >
                <option value="de">Deutsch (de)</option>
                <option value="uk">Українська (uk)</option>
                <option value="en">English (en)</option>
                <option value="js">JavaScript (js)</option>
                <option value="csharp">C# (csharp)</option>
                <option value="python">Python (python)</option>
              </select>
            </div>
          </div>

          {/* Term */}
          <div className="pool-form-group">
            <label>{t("pool.term", "Term / Word")} *</label>
            <input
              type="text"
              required
              placeholder={
                form.domain === "natural"
                  ? "e.g., Küche"
                  : "e.g., Array.prototype.map"
              }
              value={form.term}
              onChange={(e) => setForm({ ...form, term: e.target.value })}
            />
          </div>

          {/* Category */}
          <div className="pool-form-group">
            <label>{t("pool.category", "Category / Topic")}</label>
            <input
              type="text"
              placeholder="e.g., Möbel, B1, C# OOP"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          {form.domain === "natural" && (
            <div className="pool-form-group">
              <label>{t("pool.gender", "Артикль / Рід")}</label>
              <select
                value={form.gender || ""}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="">Без артикля</option>
                <option value="der">der (Чоловічий)</option>
                <option value="die">die (Жіночий)</option>
                <option value="das">das (Середній)</option>
                <option value="die_pl">die (Множина)</option>
              </select>
            </div>
          )}

          {/* Translation (only for natural languages) */}
          {form.domain === "natural" && (
            <div className="pool-form-group">
              <label>{t("pool.translation", "Translation (Ukrainian)")}</label>
              <input
                type="text"
                placeholder="e.g., кухня"
                value={form.translationUk}
                onChange={(e) =>
                  setForm({ ...form, translationUk: e.target.value })
                }
              />
            </div>
          )}

          {/* Dynamic Relations Section */}
          <div className="pool-relations-box">
            <h3 className="pool-relations-title">
              {t("pool.relationsTitle", "Link to another concept")}
            </h3>

            {form.domain === "natural" ? (
              <div className="pool-form-group">
                <label>{t("pool.synonym", "Synonym / See also")}</label>
                <input
                  type="text"
                  placeholder="e.g., Tisch"
                  value={form.synonymTarget}
                  onChange={(e) =>
                    setForm({ ...form, synonymTarget: e.target.value })
                  }
                />
              </div>
            ) : (
              <div className="pool-form-row">
                <div className="pool-form-group">
                  <label>{t("pool.equivalentType", "Relation Type")}</label>
                  <select
                    value={form.equivalentType}
                    onChange={(e) =>
                      setForm({ ...form, equivalentType: e.target.value })
                    }
                  >
                    <option value="EQUIVALENT_IN">Equivalent In</option>
                    <option value="IS_A">Is A (Type of)</option>
                    <option value="HAS_MEMBER">Has Member</option>
                    <option value="DEPRECATED_BY">Deprecated By</option>
                  </select>
                </div>
                <div className="pool-form-group">
                  <label>{t("pool.targetLang", "Target Language")}</label>
                  <select
                    value={form.equivalentLang}
                    onChange={(e) =>
                      setForm({ ...form, equivalentLang: e.target.value })
                    }
                  >
                    <option value="js">JavaScript</option>
                    <option value="csharp">C#</option>
                    <option value="python">Python</option>
                  </select>
                </div>
                <div
                  className="pool-form-group"
                  style={{ gridColumn: "span 2" }}
                >
                  <label>{t("pool.targetTerm", "Target Concept")}</label>
                  <input
                    type="text"
                    placeholder="e.g., Enumerable.Select"
                    value={form.equivalentTarget}
                    onChange={(e) =>
                      setForm({ ...form, equivalentTarget: e.target.value })
                    }
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn-hex-game pool-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? t("pool.submitting", "Submitting...")
              : t("pool.submitBtn", "Add to Pool")}
          </button>

          {status && (
            <div className={`pool-status ${status.type}`}>
              {status.type === "success" ? (
                <span>
                  ✅ {t("pool.addedSuccess", "Successfully added:")}{" "}
                  <strong>{status.term}</strong> ({t("pool.idLabel", "ID")}:{" "}
                  {status.id})
                </span>
              ) : (
                status.text
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
