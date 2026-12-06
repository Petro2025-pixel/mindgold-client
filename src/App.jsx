import React, { useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./i18n";

import { Header } from "./components/Header/Header";
import { Footer } from "./components/Footer/Footer";
import { MainMenu } from "./components/MainMenu/MainMenu";
import { SystemDiagnostics } from "./components/SystemDiagnostics/SystemDiagnostics";
import NotFoundPage from "./components/NotFoundPage/NotFoundPage";
import { Modal } from "./components/Modal/Modal";
import { CookieConsent } from "./components/CookieConsent/CookieConsent";
import GameScreen from "./components/Game/GameScreen";
import QuizList from "./components/Game/QuizList";
import CategoryList from "./components/CategoryList/CategoryList";
import Leaderboard from "./components/Leaderboard/Leaderboard";
import AboutPage from "./components/About/AboutPage";
import EditorPage from "./components/Editor/EditorPage";
import CheatSheetCategories from "./components/CheatSheet/CheatSheetCategories";
import CheatSheetQuizList from "./components/CheatSheet/CheatSheetQuizList";
import CheatSheetQuiz from "./components/CheatSheet/CheatSheetQuiz";
import PoolPage from "./components/Pool/PoolPage";
import DictionaryPage from "./components/Dictionary/DictionaryPage";
import { AuthProvider } from "./context/AuthContext";
import "./index.css";

/**
 * GameScreen Component.
 * Temporary placeholder screen for the primary MindGold gameplay interface.
 *
 * @component
 * @returns {React.ReactElement} The rendered game screen placeholder.
 */
// const GameScreen = () => {
//   const { t } = useTranslation();
//   return (
//     <div style={{ textAlign: "center", marginTop: "5rem", color: "#ffffff" }}>
//       <h2>{t("screens.game", "Game Screen")}</h2>
//       <p style={{ color: "var(--text-muted, #a0a0b0)" }}>
//         {t("screens.inProgress", "Development in progress...")}
//       </p>
//     </div>
//   );
// };

/**
 * EditorScreen Component.
 * Temporary placeholder screen for the quiz creation and editor module.
 *
 * @component
 * @returns {React.ReactElement} The rendered editor screen placeholder.
 */
// const EditorScreen = () => {
//   const { t } = useTranslation();
//   return (
//     <div style={{ textAlign: "center", marginTop: "5rem", color: "#ffffff" }}>
//       <h2>{t("screens.editor", "Quiz Editor")}</h2>
//       <p style={{ color: "var(--text-muted, #a0a0b0)" }}>
//         {t("screens.inProgress", "Development in progress...")}
//       </p>
//     </div>
//   );
// };

/**
 * App Component.
 * Root application module managing primary routing, global UI layout,
 * modal dialog instances, and cookie compliance prompts.
 *
 * @component
 * @returns {React.ReactElement} The application root element.
 */
export default function App() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <AuthProvider>
      <div className="app-container d-flex flex-column min-vh-100">
        {/* Navigation Header with Language & Status Bar */}
        <Header />

        {/* Main Content Viewport */}
        <main className="main-content flex-grow-1">
          <Routes>
            <Route
              path="/"
              element={<MainMenu onNavigate={(route) => navigate(route)} />}
            />
            <Route path="/diagnostics" element={<SystemDiagnostics />} />
            <Route path="/game" element={<CategoryList />} />
            <Route path="/game/category/:category" element={<QuizList />} />
            <Route path="/game/:slug" element={<GameScreen />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/editor" element={<EditorPage />} />

            {/* CheatSheet — study mode (3 levels) */}
            <Route path="/cheatsheet" element={<CheatSheetCategories />} />
            <Route
              path="/cheatsheet/category/:category"
              element={<CheatSheetQuizList />}
            />
            <Route path="/cheatsheet/:slug" element={<CheatSheetQuiz />} />
            <Route path="/pool" element={<PoolPage />} />
            <Route path="/dictionary" element={<DictionaryPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        {/* Persistent Footer Component */}
        <Footer />

        {/* GDPR Cookie Consent Notice */}
        <CookieConsent />
      </div>
    </AuthProvider>
  );
}
