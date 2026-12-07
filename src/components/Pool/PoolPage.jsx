import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { apiFetch } from "../../api/client";
import { useLocation, useSearchParams } from "react-router-dom";
import "./Pool.css";

/**
 * PoolPage component allows authenticated users to submit or edit dictionary entries.
 * Detects edit mode via the `?edit=ID` URL parameter.
 *
 * @component
 * @returns {JSX.Element} The rendered Pool page.
 */
export default function PoolPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();

  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditing = !!editId;

  const [form, setForm] = useState({
    domain: "natural",
    lang: "de",
    term: location.state?.prefillTerm || "",
    translationUk: "",
    category: "general",
    partOfSpeech: "noun", // 'noun' | 'verb' | 'adjective' | 'preposition'

    // German specifics
    gender: "",
    isReflexive: false,
    verbPreposition: "",
    grammaticalCase: "",
    adjectiveDeclension: "",

    // Common (German nouns/adjectives)
    genitiveSingular: "",
    nominativePlural: "",
    comparative: "",
    superlative: "",

    // English specifics (future)
    isIrregularVerb: false,
    pastSimple: "",
    pastParticiple: "",

    // Relations
    synonymTarget: "",
    equivalentTarget: "",
    equivalentLang: "js",
    equivalentType: "EQUIVALENT_IN",
  });

  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Load existing data if in edit mode
  useEffect(() => {
    if (editId) {
      setIsLoadingData(true);
      apiFetch(`/submissions/${editId}`)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load entry");
          return res.json();
        })
        .then((data) => {
          setForm({
            domain: data.domain || "natural",
            lang: data.lang || "de",
            term: data.term || "",
            translationUk: data.translation?.uk || "",
            category: data.category || "general",
            partOfSpeech: data.partOfSpeech || "noun",

            // German
            gender: data.gender || "",
            isReflexive: data.isReflexive || false,
            verbPreposition: data.verbPreposition || "",
            grammaticalCase: data.grammaticalCase || "",
            adjectiveDeclension: data.adjectiveDeclension || "",

            // Common
            genitiveSingular: data.genitiveSingular || "",
            nominativePlural: data.nominativePlural || "",
            comparative: data.comparative || "",
            superlative: data.superlative || "",

            synonymTarget: data.relations?.[0]?.target || "",
            equivalentTarget: "",
            equivalentLang: "js",
            equivalentType: "EQUIVALENT_IN",
          });
        })
        .catch((err) => setStatus({ type: "error", text: err.message }))
        .finally(() => setIsLoadingData(false));
    }
  }, [editId]);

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
      partOfSpeech: form.partOfSpeech,
      isReflexive: form.isReflexive,
      verbPreposition: form.verbPreposition || null,
      grammaticalCase: form.grammaticalCase || null,
      adjectiveDeclension: form.adjectiveDeclension || null,
      genitiveSingular: form.genitiveSingular || null,
      nominativePlural: form.nominativePlural || null,
      comparative: form.comparative || null,
      superlative: form.superlative || null,
    };

    try {
      const method = isEditing ? "PUT" : "POST";
      const url = isEditing ? `/submissions/${editId}` : "/submissions";

      const res = await apiFetch(url, {
        method: method,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Server error");
      }

      const data = await res.json();

      setStatus({
        type: "success",
        text: isEditing
          ? t("pool.updatedSuccess", "Successfully updated!")
          : "Success",
        term: form.term,
        id: data.id || data.doc?._id || editId,
      });

      if (!isEditing) {
        // Reset form fields only if creating new
        setForm({
          ...form,
          term: "",
          translationUk: "",
          gender: "",
          category: "general",
          synonymTarget: "",
          equivalentTarget: "",
        });
      }
    } catch (err) {
      setStatus({
        type: "error",
        text: err.message || t("pool.errorMsg", "Failed to submit."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="pool-page">
        <div className="pool-status">{t("pool.loading", "Loading...")}</div>
      </div>
    );
  }

  return (
    <div className="pool-page">
      <header className="pool-header">
        <h1 className="pool-title">
          📚{" "}
          {isEditing
            ? t("pool.editTitle", "Edit Term")
            : t("pool.title", "Contribution Pool")}
        </h1>
        <p className="pool-subtitle">
          {isEditing
            ? t("pool.editSubtitle", "Update the details of this term.")
            : t(
                "pool.subtitle",
                "Add a new term or concept. It will be reviewed by an admin.",
              )}
        </p>
      </header>

      <div className="pool-card-container">
        <form className="pool-form" onSubmit={handleSubmit}>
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

          <div className="pool-form-group">
            <label>{t("pool.category", "Category / Topic")}</label>
            <input
              type="text"
              placeholder="e.g., Möbel, B1, C# OOP"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>
          {/* Part of Speech selector (always visible for natural languages) */}
          {form.domain === "natural" && (
            <div className="pool-form-group">
              <label>{t("pool.partOfSpeech", "Part of Speech")}</label>
              <select
                value={form.partOfSpeech}
                onChange={(e) =>
                  setForm({ ...form, partOfSpeech: e.target.value })
                }
              >
                <option value="noun">{t("pool.posNoun", "Noun")}</option>
                <option value="verb">{t("pool.posVerb", "Verb")}</option>
                <option value="adjective">
                  {t("pool.posAdj", "Adjective")}
                </option>
                <option value="preposition">
                  {t("pool.posPrep", "Preposition")}
                </option>
              </select>
            </div>
          )}

          {/* ================= GERMAN GRAMMAR ================= */}
          {form.domain === "natural" && form.lang === "de" && (
            <>
              {/* Noun fields */}
              {form.partOfSpeech === "noun" && (
                <div className="pool-relations-box">
                  <h3 className="pool-relations-title">
                    {t("pool.nounRules", "Noun Rules (German)")}
                  </h3>
                  <div className="pool-form-row">
                    <div className="pool-form-group">
                      <label>{t("pool.gender", "Article")}</label>
                      <select
                        value={form.gender || ""}
                        onChange={(e) =>
                          setForm({ ...form, gender: e.target.value })
                        }
                      >
                        <option value="">-</option>
                        <option value="der">der</option>
                        <option value="die">die</option>
                        <option value="das">das</option>
                        <option value="die_pl">die (Plural)</option>
                      </select>
                    </div>
                    <div className="pool-form-group">
                      <label>
                        {t("pool.genitiveSingular", "Genitiv Singular")}
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., des Tisches"
                        value={form.genitiveSingular}
                        onChange={(e) =>
                          setForm({ ...form, genitiveSingular: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="pool-form-group">
                    <label>
                      {t("pool.nominativePlural", "Nominativ Plural")}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., die Tische"
                      value={form.nominativePlural}
                      onChange={(e) =>
                        setForm({ ...form, nominativePlural: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}

              {/* Verb fields */}
              {form.partOfSpeech === "verb" && (
                <div className="pool-relations-box">
                  <h3 className="pool-relations-title">
                    {t("pool.verbRules", "Verb Rules (German)")}
                  </h3>
                  <div
                    className="pool-form-group"
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.isReflexive}
                      onChange={(e) =>
                        setForm({ ...form, isReflexive: e.target.checked })
                      }
                      id="isReflexive"
                    />
                    <label htmlFor="isReflexive">
                      {t("pool.isReflexive", "Reflexive (sich)")}
                    </label>
                  </div>

                  <div className="pool-form-group">
                    <label>
                      {t("pool.auxiliaryVerb", "Auxiliary Verb (Perfekt)")}
                    </label>
                    <select
                      value={form.auxiliaryVerb || ""}
                      onChange={(e) =>
                        setForm({ ...form, auxiliaryVerb: e.target.value })
                      }
                    >
                      <option value="">-</option>
                      <option value="haben">haben</option>
                      <option value="sein">sein</option>
                    </select>
                  </div>

                  <div className="pool-form-row">
                    <div className="pool-form-group">
                      <label>{t("pool.preposition", "Preposition")}</label>
                      <input
                        type="text"
                        placeholder="e.g., auf"
                        value={form.verbPreposition}
                        onChange={(e) =>
                          setForm({ ...form, verbPreposition: e.target.value })
                        }
                      />
                    </div>
                    <div className="pool-form-group">
                      <label>{t("pool.case", "Case")}</label>
                      <select
                        value={form.grammaticalCase}
                        onChange={(e) =>
                          setForm({ ...form, grammaticalCase: e.target.value })
                        }
                      >
                        <option value="">-</option>
                        <option value="Akkusativ">Akkusativ</option>
                        <option value="Dativ">Dativ</option>
                        <option value="Genitiv">Genitiv</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Adjective fields */}
              {form.partOfSpeech === "adjective" && (
                <div className="pool-relations-box">
                  <h3 className="pool-relations-title">
                    {t("pool.adjRules", "Adjective Rules (German)")}
                  </h3>
                  <div className="pool-form-row">
                    <div className="pool-form-group">
                      <label>{t("pool.declension", "Declension")}</label>
                      <select
                        value={form.adjectiveDeclension}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            adjectiveDeclension: e.target.value,
                          })
                        }
                      >
                        <option value="">-</option>
                        <option value="stark">Strong</option>
                        <option value="schwach">Weak</option>
                        <option value="gemischt">Mixed</option>
                      </select>
                    </div>
                    <div className="pool-form-group">
                      <label>{t("pool.comparative", "Comparative")}</label>
                      <input
                        type="text"
                        placeholder="e.g., schneller"
                        value={form.comparative}
                        onChange={(e) =>
                          setForm({ ...form, comparative: e.target.value })
                        }
                      />
                    </div>
                    <div className="pool-form-group">
                      <label>{t("pool.superlative", "Superlative")}</label>
                      <input
                        type="text"
                        placeholder="e.g., am schnellsten"
                        value={form.superlative}
                        onChange={(e) =>
                          setForm({ ...form, superlative: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Preposition fields */}
              {form.partOfSpeech === "preposition" && (
                <div className="pool-relations-box">
                  <h3 className="pool-relations-title">
                    {t("pool.prepRules", "Preposition Rules (German)")}
                  </h3>
                  <div className="pool-form-group">
                    <label>{t("pool.case", "Case")}</label>
                    <select
                      value={form.grammaticalCase}
                      onChange={(e) =>
                        setForm({ ...form, grammaticalCase: e.target.value })
                      }
                    >
                      <option value="">-</option>
                      <option value="Akkusativ">Akkusativ</option>
                      <option value="Dativ">Dativ</option>
                      <option value="Genitiv">Genitiv</option>
                      <option value="Wechsel">Wechsel (Akk/Dat)</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================= ENGLISH GRAMMAR (future) ================= */}
          {form.domain === "natural" && form.lang === "en" && (
            <div className="pool-relations-box">
              <h3 className="pool-relations-title">
                {t("pool.engRules", "English Rules")}
              </h3>
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "#8a8da0",
                  marginBottom: "10px",
                }}
              >
                {t(
                  "pool.engRulesHint",
                  "English grammar fields are under development.",
                )}
              </p>
            </div>
          )}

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
              : isEditing
                ? t("pool.saveBtn", "Save Changes")
                : t("pool.submitBtn", "Add to Pool")}
          </button>

          {status && (
            <div className={`pool-status ${status.type}`}>
              {status.type === "success" ? (
                <span>
                  ✅{" "}
                  {isEditing
                    ? t("pool.updatedSuccess", "Successfully updated:")
                    : t("pool.addedSuccess", "Successfully added:")}{" "}
                  <strong>{status.term}</strong>
                  {!isEditing && ` (${t("pool.idLabel", "ID")}: ${status.id})`}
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
