import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as expensesApi from "../api/expenses";
import { parseApiError } from "../api/client";
import { currentMonthValue, formatCurrency, formatShortDate } from "../utils/format";
import "./Dashboard.css";

function getMonthRange(monthStr) {
  const [year, mon] = monthStr.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const mm = String(mon).padStart(2, "0");
  return {
    from: `${year}-${mm}-01`,
    to: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

export default function Dashboard() {
  const [month, setMonth] = useState(() => currentMonthValue());
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const range = getMonthRange(month);
        const [summaryData, listData] = await Promise.all([
          expensesApi.summary(month),
          expensesApi.list({
            from: range.from,
            to: range.to,
            sort: "date_desc",
            page: 1,
            limit: 8,
          }),
        ]);

        if (!cancelled) {
          setSummary(summaryData);
          setRecent(listData.data || []);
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

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [month, reloadKey]);

  const topCategory = summary?.byCategory?.[0] || null;
  const categoryCount = summary?.byCategory?.length || 0;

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
              <div className="stat-label">Total spent this month</div>
              <div className="stat-value amount">{formatCurrency(summary.total)}</div>
            </div>

            <div className="stat-box">
              <div className="stat-label">Number of expenses</div>
              <div className="stat-value num">{summary.count}</div>
            </div>

            <div className="stat-box">
              <div className="stat-label">Highest category</div>
              <div className="stat-value-row">
                <span className="stat-value">{topCategory ? topCategory.category : "—"}</span>
                {topCategory ? (
                  <span className="stat-sub amount">{formatCurrency(topCategory.total)}</span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="panel-card">
              <div className="panel-header">
                <h2>Spending by category</h2>
                <span className="panel-meta num">
                  {categoryCount} {categoryCount === 1 ? "category" : "categories"}
                </span>
              </div>
              <div className="panel-body">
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
            </div>

            <div className="panel-card">
              <div className="panel-header">
                <h2>Recent expenses</h2>
                <Link to="/expenses" className="text-link" style={{ fontSize: "13px" }}>
                  View all
                </Link>
              </div>
              <div className="table-wrap">
                <table className="recent-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th className="col-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((item) => (
                      <tr key={item._id}>
                        <td className="num muted">{formatShortDate(item.date)}</td>
                        <td>{item.title}</td>
                        <td className="muted">{item.category}</td>
                        <td className="col-right amount">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
