
import { useRef, useState } from "react";
import "./App.css";

import Overview from "./pages/Overview";
import Incidents from "./pages/Incidents";
import Investigations from "./pages/Investigations";
import Sidebar from "./components/Sidebar";

import type { InvestigationResponse } from "./services/api";

export type Page =
  | "overview"
  | "incidents"
  | "investigations";

function App() {
  const [page, setPage] = useState<Page>("overview");

  const [investigationReport, setInvestigationReport] =
    useState<InvestigationResponse | null>(null);

  const [requestBusy, setRequestBusy] = useState(false);

  const requestLock = useRef(false);

  // Update shared request lock
  function handleBusyChange(busy: boolean) {
    requestLock.current = busy;
    setRequestBusy(busy);
  }

  // Prevent navigation during active requests
  function handleNavigate(nextPage: Page) {
    if (requestLock.current) {
      return;
    }

    setPage(nextPage);
  }

  // Store successful investigation report
  function handleViewInvestigation(
    report: InvestigationResponse
  ) {
    setInvestigationReport(report);
    setPage("investigations");
  }

  return (
    <div className="app-layout">
      <Sidebar
        currentPage={page}
        onNavigate={handleNavigate}
        disabled={requestBusy}
      />

      <main className="main-content">

        {requestBusy && (
          <div
            className="global-request-notice"
            role="status"
          >
            Operation in progress. Please wait before
            switching pages.
          </div>
        )}

        {page === "overview" && (
          <Overview
            onBusyChange={handleBusyChange}
          />
        )}

        {page === "incidents" && (
          <Incidents
            onViewInvestigation={handleViewInvestigation}
            onBusyChange={handleBusyChange}
          />
        )}

        {page === "investigations" && (
          <Investigations
            report={investigationReport}
          />
        )}
      </main>
    </div>
  );
}

export default App;
