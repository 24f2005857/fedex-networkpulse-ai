
import { useEffect, useRef, useState } from "react";
import "./App.css";

import Overview from "./pages/Overview";
import Incidents from "./pages/Incidents";
import Investigations from "./pages/Investigations";
import Sidebar from "./components/Sidebar";

import {
  getInvestigation,
  type InvestigationResponse,
} from "./services/api";

export type Page =
  | "overview"
  | "incidents"
  | "investigations";

const LAST_INVESTIGATION_KEY =
  "networkpulse_last_investigation_id";

function App() {
  const [page, setPage] = useState<Page>("overview");

  const [investigationReport, setInvestigationReport] =
    useState<InvestigationResponse | null>(null);

  const [requestBusy, setRequestBusy] = useState(false);

  const [restoringInvestigation, setRestoringInvestigation] =
    useState(true);

  const requestLock = useRef(false);

  // Restore the last selected investigation after a page refresh.
  useEffect(() => {
    let cancelled = false;

    async function restoreInvestigation() {
      try {
        const savedId = localStorage.getItem(
          LAST_INVESTIGATION_KEY
        );

        if (!savedId) {
          return;
        }

        const investigationId = Number(savedId);

        if (
          !Number.isInteger(investigationId) ||
          investigationId <= 0
        ) {
          localStorage.removeItem(
            LAST_INVESTIGATION_KEY
          );
          return;
        }

        const report = await getInvestigation(
          investigationId
        );

        if (!cancelled) {
          setInvestigationReport(report);
        }
      } catch (error) {
        console.error(
          "Could not restore the previous investigation:",
          error
        );

        if (!cancelled) {
          localStorage.removeItem(
            LAST_INVESTIGATION_KEY
          );
        }
      } finally {
        if (!cancelled) {
          setRestoringInvestigation(false);
        }
      }
    }

    restoreInvestigation();

    return () => {
      cancelled = true;
    };
  }, []);

  // Update shared request lock.
  function handleBusyChange(busy: boolean) {
    requestLock.current = busy;
    setRequestBusy(busy);
  }

  // Prevent navigation during active requests.
  function handleNavigate(nextPage: Page) {
    if (requestLock.current) {
      return;
    }

    setPage(nextPage);
  }

  // Store the report and its ID for future restoration.
  function handleViewInvestigation(
    report: InvestigationResponse
  ) {
    setInvestigationReport(report);

    localStorage.setItem(
      LAST_INVESTIGATION_KEY,
      String(report.id)
    );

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
          restoringInvestigation &&
          !investigationReport ? (
            <section className="investigations-page">
              <div className="investigation-panel investigation-empty">
                <h2>Restoring Investigation</h2>
                <p>
                  Retrieving your previous report from
                  the backend...
                </p>
              </div>
            </section>
          ) : (
            <Investigations
              report={investigationReport}
            />
          )
        )}

      </main>
    </div>
  );
}

export default App;
