import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { apiFetch } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { Breadcrumb } from "../Breadcrumb/Breadcrumb";
import { Modal } from "../Modal/Modal";

import "./Dictionary.css";

/**
 * DictionaryPage — displays all dictionary entries.
 * Supports filtering, searching, grid/list view modes, and admin actions (approve/delete).
 *
 * @component
 * @returns {JSX.Element}
 */
export default function DictionaryPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & View Modes
  const [searchTerm, setSearchTerm] = useState("");
  const [filterLang, setFilterLang] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "list"

  // Modal State for Deletion
  const [deleteTarget, setDeleteTarget] = useState(null);

  /**
   * Fetches submissions from the API.
   * Automatically sets the language filter if all loaded items share the same language.
   */
  useEffect(() => {
    setLoading(true);
    apiFetch("/submissions")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load dictionary");
        return r.json();
      })
      .then((data) => {
        const loadedItems = data.items || [];
        setItems(loadedItems);

        // Auto-select language if the dictionary contains only one unique language
        if (loadedItems.length > 0) {
          const uniqueLangs = [...new Set(loadedItems.map((i) => i.lang))];
          if (uniqueLangs.length === 1) {
            setFilterLang(uniqueLangs[0]);
          }
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  /**
   * Handles the deletion of a dictionary entry.
   */
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/submissions/${deleteTarget._id}`, { method: "DELETE" });
      setItems(items.filter((i) => i._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  /**
   * Approves a pending submission.
   * @param {string} id - The submission ID.
   */
  const handleApprove = async (id) => {
    try {
      await apiFetch(`/submissions/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "approved" }),
      });
      setItems(
        items.map((i) => (i._id === id ? { ...i, status: "approved" } : i)),
      );
    } catch (err) {
      alert(`Approve failed: ${err.message}`);
    }
  };
  const uniqueCategories = [
    ...new Set(items.map((i) => i.category).filter(Boolean)),
  ];
  // Filter items based on search and language
  const filteredItems = items.filter((item) => {
    const matchesLang = filterLang ? item.lang === filterLang : true;
    const matchesCategory = filterCategory
      ? item.category === filterCategory
      : true;
    const matchesSearch = searchTerm
      ? item.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.translation?.uk &&
          item.translation.uk.toLowerCase().includes(searchTerm.toLowerCase()))
      : true;
    return matchesLang && matchesCategory && matchesSearch;
  });

  if (loading)
    return (
      <div className="dict-page">
        <div className="dict-status">
          {t("dictionary.loading", "Loading...")}
        </div>
      </div>
    );
  if (error)
    return (
      <div className="dict-page">
        <div className="dict-status error">{error}</div>
      </div>
    );

  return (
    <div className="dict-page">
      {/* <Breadcrumb
        items={[
          { label: t("menu.title", "Home"), to: "/" },
          {
            label: t("menu.dictionary.title", "Dictionary"),
            to: "/dictionary",
          },
        ]}
      /> */}

      <header className="dict-header">
        <h1 className="dict-title">
          📖 {t("menu.dictionary.title", "My Dictionary")}
        </h1>
        <p className="dict-subtitle">
          {t("menu.dictionary.desc", "Your personal vocabulary")}
        </p>
      </header>

      {/* Controls */}
      <div className="dict-controls">
        <input
          type="text"
          placeholder={t("dictionary.search", "Search words...")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="dict-search"
        />
        <select
          value={filterLang}
          onChange={(e) => setFilterLang(e.target.value)}
          className="dict-select"
        >
          <option value="">{t("dictionary.allLangs", "All languages")}</option>
          <option value="de">Deutsch</option>
          <option value="uk">Українська</option>
          <option value="en">English</option>
          <option value="js">JavaScript</option>
          <option value="csharp">C#</option>
          <option value="python">Python</option>
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="dict-select"
        >
          <option value="">
            {t("dictionary.allCategories", "All categories")}
          </option>
          {uniqueCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="view-toggle">
          <button
            className={viewMode === "grid" ? "active" : ""}
            onClick={() => setViewMode("grid")}
          >
            {t("dictionary.viewGrid", "Grid")}
          </button>
          <button
            className={viewMode === "list" ? "active" : ""}
            onClick={() => setViewMode("list")}
          >
            {t("dictionary.viewList", "List")}
          </button>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="dict-status">
          {t("dictionary.empty", "No entries found.")}
        </div>
      ) : (
        <div className={viewMode === "grid" ? "dict-grid" : "dict-list"}>
          {filteredItems.map((item) => (
            <div
              key={item._id}
              className={viewMode === "grid" ? "dict-card" : "dict-row"}
            >
              <div className="dict-card-header">
                <span className="dict-badge">{item.lang.toUpperCase()}</span>

                {item.category && item.category !== "general" && (
                  <span className="dict-category-badge">{item.category}</span>
                )}

                {user?.role === "admin" && (
                  <div className="dict-actions">
                    {item.status === "pending" && (
                      <button
                        className="btn-approve"
                        onClick={() => handleApprove(item._id)}
                        title={t("dictionary.approve", "Approve")}
                      >
                        ✅ {t("dictionary.pending", "Pending")}
                      </button>
                    )}
                    <button
                      className="btn-edit"
                      onClick={() => navigate(`/pool?edit=${item._id}`)}
                      title={t("dictionary.edit", "Edit")}
                    >
                      ✏️
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => setDeleteTarget(item)}
                      title={t("dictionary.delete", "Delete")}
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>

              <div className="dict-card-body">
                <h3 className={`dict-term text-${item.gender || "default"}`}>
                  {item.isReflexive ? "sich " : ""}
                  {item.gender && item.gender !== "die_pl"
                    ? `${item.gender} `
                    : item.gender === "die_pl"
                      ? "die "
                      : ""}
                  {item.term}
                </h3>

                {item.lang === "de" &&
                  item.partOfSpeech === "verb" &&
                  item.verbPreposition && (
                    <p className="dict-grammar">
                      + {item.verbPreposition} ({item.grammaticalCase})
                    </p>
                  )}
                {item.lang === "de" &&
                  item.partOfSpeech === "verb" &&
                  item.auxiliaryVerb && (
                    <p className="dict-grammar">
                      Perfekt: {item.auxiliaryVerb}
                    </p>
                  )}

                {item.lang === "de" &&
                  item.partOfSpeech === "noun" &&
                  item.nominativePlural && (
                    <p className="dict-grammar">Pl: {item.nominativePlural}</p>
                  )}
                {item.translation && item.translation.uk && (
                  <p className="dict-translation">{item.translation.uk}</p>
                )}
              </div>

              {item.relations && item.relations.length > 0 && (
                <div className="dict-card-footer">
                  <span className="dict-relations-label">
                    {t("dictionary.relations", "Relations:")}
                  </span>
                  <div className="dict-relations-list">
                    {item.relations.map((rel, idx) => (
                      <button
                        key={idx}
                        className="dict-relation-chip"
                        onClick={() => {
                          const existing = items.find(
                            (i) =>
                              i.term.toLowerCase() === rel.target.toLowerCase(),
                          );
                          if (existing) {
                            navigate(`/pool?edit=${existing._id}`);
                          } else {
                            navigate("/pool", {
                              state: { prefillTerm: rel.target },
                            });
                          }
                        }}
                        title={t(
                          "dictionary.clickToSearch",
                          "Click to open or create",
                        )}
                      >
                        {rel.type === "SYNONYM" ? "🟰" : "🔗"} {rel.target}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <Modal
          isOpen={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title={t("dictionary.deleteTitle", "Delete Entry?")}
        >
          <p className="modal-text-primary">
            {t(
              "dictionary.deleteConfirmText",
              "Are you sure you want to delete",
            )}{" "}
            <strong>{deleteTarget.term}</strong>?
          </p>
          <p className="modal-text-muted">
            {t("dictionary.deleteWarning", "This action cannot be undone.")}
          </p>
          <div className="modal-actions">
            <button
              className="btn-modal btn-modal-cancel"
              onClick={() => setDeleteTarget(null)}
            >
              {t("dictionary.cancel", "Cancel")}
            </button>
            <button
              className="btn-modal btn-modal-danger"
              onClick={handleDelete}
            >
              {t("dictionary.deleteBtn", "Delete")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
