
import { useState } from "react";
import "./App.css";

import Overview from "./pages/Overview";
import Incidents from "./pages/Incidents";
import Investigations from "./pages/Investigations";
import Sidebar from "./components/Sidebar";

export type Page =
  | "overview"
  | "incidents"
  | "investigations";

function App() {
  const [page, setPage] = useState<Page>("overview");

  function handleViewInvestigation() {
    setPage("investigations");
  }

  return (
    <div className="app-layout">
      <Sidebar
        currentPage={page}
        onNavigate={setPage}
      />

      <main className="main-content">
        {page === "overview" && <Overview />}

        {page === "incidents" && (
          <Incidents
            onViewInvestigation={handleViewInvestigation}
          />
        )}

        {page === "investigations" && (
          <Investigations />
        )}
      </main>
    </div>
  );
}

export default App;
