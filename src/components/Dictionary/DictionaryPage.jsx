import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { apiFetch } from "../../api/client";
import { Breadcrumb } from "../Breadcrumb/Breadcrumb";
import "./Dictionary.css";

/**
 * DictionaryPage — displays all dictionary entries (words and concepts).
 * Renders a grid of cards with color-coded genders and relation chips.
 *
 * @component
 * @returns {JSX.Element}
 */
export default function DictionaryPage() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterLang, setFilterLang] = useState("");

  useEffect(() => {
    setLoading(true);
    apiFetch("/submissions")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load dictionary");
        return r.json();
      })
      .then((data) => {
        setItems(data.items || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Filter items by language
  const filteredItems = filterLang
    ? items.filter((item) => item.lang === filterLang)
    : items;

  if (loading) {
    return (
      <div className="dict-page">
        <div className="dict-status">
          {t("dictionary.loading", "Завантаження...")}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dict-page">
        <div className="dict-status error">{error}</div>
      </div>
    );
  }

  return (
    <div className="dict-page">
      <Breadcrumb
        items={[
          { label: t("menu.title", "Головна"), to: "/" },
          { label: t("menu.dictionary.title", "Словник"), to: "/dictionary" },
        ]}
      />

      <header className="dict-header">
        <h1 className="dict-title">
          📖 {t("menu.dictionary.title", "Мій Словник")}
        </h1>
        <p className="dict-subtitle">
          {t("menu.dictionary.desc", "Ваш персональний словник термінів")}
        </p>
      </header>

      <div className="dict-filters">
        <select
          value={filterLang}
          onChange={(e) => setFilterLang(e.target.value)}
        >
          <option value="">{t("dictionary.allLangs", "Всі мови")}</option>
          <option value="de">Deutsch</option>
          <option value="uk">Українська</option>
          <option value="en">English</option>
          <option value="js">JavaScript</option>
          <option value="csharp">C#</option>
          <option value="python">Python</option>
        </select>
      </div>

      {filteredItems.length === 0 ? (
        <div className="dict-status">
          {t("dictionary.empty", "Словник поки порожній.")}
        </div>
      ) : (
        <div className="dict-grid">
          {filteredItems.map((item) => (
            <div key={item._id} className="dict-card">
              <div className="dict-card-header">
                <span className="dict-badge">{item.lang.toUpperCase()}</span>
                <span className="dict-status-badge">{item.status}</span>
              </div>

              <div className="dict-card-body">
                {/* Term with color coding based on gender */}
                <h3 className={`dict-term text-${item.gender || "default"}`}>
                  {item.gender && item.gender !== "die_pl"
                    ? `${item.gender} `
                    : item.gender === "die_pl"
                      ? "die "
                      : ""}
                  {item.term}
                </h3>

                {/* Translation */}
                {item.translation && item.translation.uk && (
                  <p className="dict-translation">{item.translation.uk}</p>
                )}

                {/* Definition (if exists) */}
                {item.definition && (
                  <p className="dict-definition">{item.definition}</p>
                )}
              </div>

              {/* Relations */}
              {item.relations && item.relations.length > 0 && (
                <div className="dict-card-footer">
                  <span className="dict-relations-label">
                    {t("dictionary.relations", "Зв'язки:")}
                  </span>
                  <div className="dict-relations-list">
                    {item.relations.map((rel, idx) => (
                      <span key={idx} className="dict-relation-chip">
                        {rel.type === "SYNONYM"
                          ? "🟰"
                          : rel.type === "EQUIVALENT_IN"
                            ? "⇄"
                            : "🔗"}{" "}
                        {rel.target}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
