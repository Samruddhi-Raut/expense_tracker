import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as expensesApi from "../api/expenses";
import { parseApiError } from "../api/client";
import { currentMonthValue, formatCurrency } from "../utils/format";
import "./Dashboard.css";

export default function Dashboard() {
  const [month, setMonth] = useState(() => currentMonthValue());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSummary() {
      setLoading(true);
      setError("");

      try {
        const data = await expensesApi.summary(month);
        if (!cancelled) {
          setSummary(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err, "Failed to load monthly summary.").message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSummary();

    return () => {
      cancelled = true;
    };
  }, [month, reloadKey]);

  return (
    <section>
      <div className="page-header">
        <h1>Dashboard</h1>
        <div className="dashboard-controls">
          <label htmlFor="dashboard-month">Month</label>
          <input
            id="dashboard-month"
            type="month"
            className="input num"
            value={month}
            max={currentMonthValue()}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="state-box muted">Loading summary...</div>
      ) : error ? (
        <div className="alert" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm" onClick={retry}>
            Retry
          </button>
        </div>
      ) : !summary || summary.count === 0 ? (
        <div className="state-box">
          <p className="muted">No expenses recorded for this month.</p>
          <Link to="/expenses/new" className="text-link">
            Add expense
          </Link>
        </div>
      ) : (
        <>
          <div className="summary-stats">
            <div className="stat-box">
              <div className="stat-label">This month</div>
              <div className="stat-value amount">{formatCurrency(summary.total)}</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Expenses</div>
              <div className="stat-value num">{summary.count}</div>
            </div>
          </div>

          <div className="category-breakdown">
            <h2>By category</h2>
            <div className="bar-list">
              {summary.byCategory.map((item) => {
                const share = summary.total > 0 ? (item.total / summary.total) * 100 : 0;
                return (
                  <div key={item.category} className="bar-row">
                    <div className="bar-row-meta">
                      <span>{item.category}</span>
                      <div className="bar-row-values">
                        <span className="amount">{formatCurrency(item.total)}</span>
                        <span className="bar-share num">{share.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div className="bar-track" aria-hidden="true">
                      <div
                        className="bar-fill"
                        style={{ width: `${Math.min(share, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
