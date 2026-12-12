import React from "react";
import ReactDOM from "react-dom/client";
import HomePage from "./Home";
import AdminPage from "./Admin";
import Login from "./Login";
import StartupSplash from "./components/StartupSplash";
import VenueSetup from "./components/VenueSetup";
import LanguageSelection from "./components/LanguageSelection";
import { applyVenueBranding } from "./config/appConfig";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import "./styles/dark.css";
import "./styles/light.css";
import Layout from "./components/Layout";
import UsersManagement from "./UsersManagement";
import { LicenseGuard } from "./components/LicenseGuard";
import { initFontScale } from "./lib/fontScale";
import { applyThemePreference } from "./lib/theme";

initFontScale();
applyThemePreference();

import NotFound from "./NotFound";
import Profile from "./Profile";
import ReportsPage from "./Reports";
import MaintenancePage from "./Maintenance";

// Protected Route Component (only accessible when logged in)
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const sessionId = localStorage.getItem("sessionId");
  if (!sessionId) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

// Guest Route Component (only accessible when NOT logged in)
function GuestRoute({ children }: { children: React.ReactNode }) {
  const sessionId = localStorage.getItem("sessionId");
  if (sessionId) {
    return <Navigate to="/" replace />;
  }
  return children;
}

// Admin Route Component (only accessible by admins)
function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = localStorage.getItem("isAdmin") === "true";
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}

import { applyDocumentLanguage, getSavedLanguage, LanguageProvider, type Language } from "./context/LanguageContext";

// Login Wrapper to handle Theme toggle on login page
function LoginWrapper() {
  const [theme, setTheme] = React.useState<"dark" | "light">(() => {
    return (localStorage.getItem("theme") as "dark" | "light") || "dark";
  });

  React.useEffect(() => {
    if (theme === "light") {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return <Login theme={theme} toggleTheme={toggleTheme} />;
}

const root = ReactDOM.createRoot(document.getElementById("root")!);

function renderApp() {
  root.render(
    <React.StrictMode>
      <LanguageProvider>
        <LicenseGuard>
          <BrowserRouter>
            <Routes>
              <Route
                path="/login"
                element={
                  <GuestRoute>
                    <LoginWrapper />
                  </GuestRoute>
                }
              />
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/Reports" element={<ReportsPage />} />
                        <Route path="/Maintenance" element={<MaintenancePage />} />
                        <Route path="/Profile" element={<Profile />} />
                        <Route
                          path="/Admin"
                          element={
                            <AdminRoute>
                              <AdminPage />
                            </AdminRoute>
                          }
                        />
                        <Route
                          path="/Users"
                          element={
                            <AdminRoute>
                              <UsersManagement />
                            </AdminRoute>
                          }
                        />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </LicenseGuard>
      </LanguageProvider>
    </React.StrictMode>,
  );
}

async function boot(language: Language) {
  applyDocumentLanguage(language);
  const isArabic = language === "ar";
  root.render(<StartupSplash isArabic={isArabic} />);
  try {
    const response = await fetch("/api/setup");
    if (!response.ok && response.status !== 404) throw new Error("Setup status unavailable");
    if (response.ok && response.headers.get("content-type")?.includes("application/json")) {
      const { venue, needsAdmin } = await response.json();
      if (!venue) {
        document.title = isArabic ? "إعداد المكان" : "Venue setup";
        root.render(<VenueSetup needsAdmin={needsAdmin} language={language} />);
        return;
      }
      applyVenueBranding(venue);
    }
    renderApp();
  } catch {
    root.render(
      <main className="p-6">
        <p>{isArabic ? "تعذّر تحميل التطبيق." : "Could not load the app."}</p>
        <button onClick={() => window.location.reload()}>{isArabic ? "إعادة المحاولة" : "Retry"}</button>
      </main>,
    );
  }
}

const savedLanguage = getSavedLanguage();
if (savedLanguage) {
  void boot(savedLanguage);
} else {
  root.render(
    <LanguageSelection onSelect={(language) => {
      if (getSavedLanguage()) return;
      localStorage.setItem("language", language);
      void boot(language);
    }} />,
  );
}
