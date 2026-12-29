import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";

import { RefreshCw, AlertTriangle } from "lucide-react";
import "./App.css";

import Sidebar from "./components/Sidebar";

import {
  getInvestigation,
  type InvestigationResponse,
} from "./services/api";

// Lazy-loaded pages and investigation graph
const Overview = lazy(() => import("./pages/Overview"));
const Incidents = lazy(() => import("./pages/Incidents"));
const Investigations = lazy(
  () => import("./pages/Investigations")
);
const InvestigationGraph = lazy(
  () => import("./components/InvestigationGraph")
);
const ApprovalCenter = lazy(
  () => import("./pages/ApprovalCenter")
);


export type Page =
  | "overview"
  | "incidents"
  | "investigations"
  | "approvals";

const LAST_INVESTIGATION_KEY =
  "networkpulse_last_investigation_id";

const LAST_PAGE_KEY = "networkpulse_last_page";

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable.
  }
}

function removeStorage(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage may be unavailable.
  }
}

function getInitialPage(): Page {
  const savedPage = readStorage(LAST_PAGE_KEY);

    if (
    savedPage === "overview" ||
    savedPage === "incidents" ||
    savedPage === "investigations" ||
    savedPage === "approvals"
  ) {
    return savedPage;
  }

  return "overview";
}

function PageLoading() {
  return (
    <section className="investigations-page">
      <div
        className="investigation-panel investigation-empty"
        role="status"
        aria-live="polite"
      >
        <RefreshCw size={32} className="spinning" />

        <h2>Loading Page</h2>

        <p>
          Preparing the NetworkPulse workspace...
        </p>
      </div>
    </section>
  );
}

function App() {
  const [page, setPage] =
    useState<Page>(getInitialPage);

  const [investigationReport, setInvestigationReport] =
    useState<InvestigationResponse | null>(null);

  const [requestBusy, setRequestBusy] =
    useState(false);

  const [restoringInvestigation, setRestoringInvestigation] =
    useState(true);

  const [restorationError, setRestorationError] =
    useState("");

  const [refreshingReport, setRefreshingReport] =
    useState(false);

  const requestLock = useRef(false);
  const refreshLock = useRef(false);
  const reportVersion = useRef(0);

  useEffect(() => {
    writeStorage(LAST_PAGE_KEY, page);
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    const version = ++reportVersion.current;

    async function restoreInvestigation() {
      try {
        const savedId = readStorage(
          LAST_INVESTIGATION_KEY
        );

        if (!savedId) return;

        const investigationId = Number(savedId);

        if (
          !Number.isInteger(investigationId) ||
          investigationId <= 0
        ) {
          removeStorage(LAST_INVESTIGATION_KEY);
          return;
        }

        const report = await getInvestigation(
          investigationId
        );

        if (report.id !== investigationId) {
          throw new Error(
            "The returned report ID does not match."
          );
        }

        if (
          !cancelled &&
          version === reportVersion.current
        ) {
          setInvestigationReport(report);
          setRestorationError("");
        }
      } catch (error: unknown) {
        if (
          !cancelled &&
          version === reportVersion.current
        ) {
          setRestorationError(
            error instanceof Error
              ? error.message
              : "Unable to restore investigation."
          );
        }
      } finally {
        if (
          !cancelled &&
          version === reportVersion.current
        ) {
          setRestoringInvestigation(false);
        }
      }
    }

    restoreInvestigation();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleBusyChange(busy: boolean) {
    requestLock.current = busy;
    setRequestBusy(busy);
  }

  function handleNavigate(nextPage: Page) {
    if (
      requestLock.current ||
      refreshLock.current
    ) {
      return;
    }

    setPage(nextPage);
  }

  function handleViewInvestigation(
    report: InvestigationResponse
  ) {
    reportVersion.current += 1;

    setInvestigationReport(report);
    setRestorationError("");
    setRestoringInvestigation(false);

    writeStorage(
      LAST_INVESTIGATION_KEY,
      String(report.id)
    );

    setPage("investigations");
  }

  async function handleRefreshInvestigation() {
    if (
      requestLock.current ||
      refreshLock.current ||
      restoringInvestigation
    ) {
      return;
    }

    const investigationId =
      investigationReport?.id ??
      Number(
        readStorage(LAST_INVESTIGATION_KEY)
      );

    if (
      !Number.isInteger(investigationId) ||
      investigationId <= 0
    ) {
      setRestorationError(
        "No saved investigation is available."
      );
      return;
    }

    refreshLock.current = true;
    setRefreshingReport(true);
    setRestorationError("");

    const version = ++reportVersion.current;

    try {
      const report = await getInvestigation(
        investigationId
      );

      if (report.id !== investigationId) {
        throw new Error(
          "The returned report ID does not match."
        );
      }

      if (version === reportVersion.current) {
        setInvestigationReport(report);
      }
    } catch (error: unknown) {
      if (version === reportVersion.current) {
        setRestorationError(
          error instanceof Error
            ? error.message
            : "Unable to refresh investigation."
        );
      }
    } finally {
      refreshLock.current = false;
      setRefreshingReport(false);
    }
  }

  return (
    <div className="app-layout">
      <Sidebar
        currentPage={page}
        onNavigate={handleNavigate}
        disabled={requestBusy || refreshingReport}
      />

      <main className="main-content">
        {(requestBusy || refreshingReport) && (
          <div
            className="global-request-notice"
            role="status"
          >
            Operation in progress. Please wait before
            switching pages.
          </div>
        )}

        <Suspense fallback={<PageLoading />}>
          {page === "overview" && (
            <Overview
              onBusyChange={handleBusyChange}
            />
          )}

          {page === "incidents" && (
            <Incidents
              onViewInvestigation={
                handleViewInvestigation
              }
              onBusyChange={handleBusyChange}
            />
          )}

          {page === "investigations" && (
            <>
              {!restoringInvestigation &&
                (investigationReport ||
                  restorationError) && (
                  <div className="report-refresh-toolbar">
                    <span>
                      {investigationReport
                        ? `Investigation #${investigationReport.id}`
                        : "Saved Investigation"}
                    </span>

                    <button
                      type="button"
                      className="incident-view-button"
                      disabled={
                        refreshingReport || requestBusy
                      }
                      onClick={
                        handleRefreshInvestigation
                      }
                    >
                      <RefreshCw
                        size={16}
                        className={
                          refreshingReport
                            ? "spinning"
                            : ""
                        }
                      />

                      {refreshingReport
                        ? "Refreshing..."
                        : "Refresh Report"}
                    </button>
                  </div>
                )}

              {restorationError && (
                <div
                  className="report-restoration-error"
                  role="alert"
                >
                  <AlertTriangle size={20} />

                  <div>
                    <strong>
                      Unable to retrieve investigation
                    </strong>

                    <p>{restorationError}</p>

                    <p>
                      {investigationReport
                        ? "Showing the previously loaded report. Retry using Refresh Report."
                        : "Check the backend connection and retry, or run a new investigation."}
                    </p>
                  </div>
                </div>
              )}

              {restoringInvestigation &&
              !investigationReport ? (
                <section className="investigations-page">
                  <div
                    className="investigation-panel investigation-empty"
                    role="status"
                  >
                    <RefreshCw
                      size={32}
                      className="spinning"
                    />

                    <h2>Restoring Investigation</h2>

                    <p>
                      Retrieving your previous report
                      from the backend...
                    </p>
                  </div>
                </section>
              ) : (
                <>
                  <Investigations
                    report={investigationReport}
                  />

                  {investigationReport && (
                    <InvestigationGraph
                      investigationId={
                        investigationReport.id
                      }
                    />
                  )}
                </>
              )}
            </>
          )}
          {page === "approvals" && (
            <ApprovalCenter
              onBusyChange={handleBusyChange}
            />
          )}
        </Suspense>
      </main>
    </div>
  );
}

export default App;
