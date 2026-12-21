import { useState } from "react";
import { Link } from "react-router-dom";
import * as expensesApi from "../api/expenses";
import { parseApiError } from "../api/client";
import { useExpenses } from "../hooks/useExpenses";
import { EXPENSE_CATEGORIES } from "../utils/constants";
import { formatCurrency, formatDate } from "../utils/format";
import "./Expenses.css";

export default function Expenses() {
  const {
    filters,
    expenses,
    pagination,
    loading,
    error,
    updateFilter,
    setPage,
    resetFilters,
    refetch,
  } = useExpenses();

  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const hasActiveFilters = Boolean(
    filters.category || filters.from || filters.to || filters.search || filters.sort !== "date_desc"
  );

  async function handleDelete(id) {
    setDeleteError("");
    setDeletingId(id);

    try {
      await expensesApi.remove(id);
      setConfirmId(null);
      refetch();
    } catch (err) {
      setDeleteError(parseApiError(err, "Failed to delete expense.").message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>Expenses</h1>
      </div>

      <div className="filters-card">
        <div className="filters-bar">
          <div className="field">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="select"
              value={filters.category}
              onChange={(e) => updateFilter("category", e.target.value)}
            >
              <option value="">All categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-from">From date</label>
            <input
              id="filter-from"
              type="date"
              className="input num"
              value={filters.from}
              onChange={(e) => updateFilter("from", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-to">To date</label>
            <input
              id="filter-to"
              type="date"
              className="input num"
              value={filters.to}
              onChange={(e) => updateFilter("to", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-search">Search</label>
            <input
              id="filter-search"
              type="search"
              className="input"
              placeholder="Search by title..."
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="filter-sort">Sort</label>
            <select
              id="filter-sort"
              className="select"
              value={filters.sort}
              onChange={(e) => updateFilter("sort", e.target.value)}
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="amount_desc">Amount: high to low</option>
              <option value="amount_asc">Amount: low to high</option>
            </select>
          </div>
        </div>
      </div>

      {deleteError ? (
        <div className="alert" role="alert">
          <span>{deleteError}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="state-box muted">Loading expenses...</div>
      ) : error ? (
        <div className="alert" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm" onClick={refetch}>
            Retry
          </button>
        </div>
      ) : expenses.length === 0 ? (
        <div className="empty-card">
          <div className="empty-title">
            {hasActiveFilters ? "No expenses match these filters" : "No expenses recorded yet"}
          </div>
          <div className="empty-subtitle">
            {hasActiveFilters
              ? "Try widening your date range, changing the category, or clearing your search query."
              : "Add your first expense to start tracking."}
          </div>
          {hasActiveFilters ? (
            <button type="button" className="btn" onClick={resetFilters}>
              Clear filters
            </button>
          ) : (
            <Link to="/expenses/new" className="btn btn-primary">
              Add expense
            </Link>
          )}
        </div>
      ) : (
        <div className="table-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th className="col-right">Amount</th>
                  <th className="col-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => {
                  const isConfirming = confirmId === expense._id;
                  const isDeleting = deletingId === expense._id;

                  return (
                    <tr
                      key={expense._id}
                      className={isConfirming ? "row-confirming" : undefined}
                    >
                      <td className="num muted">{formatDate(expense.date)}</td>
                      <td>
                        <div>{expense.title}</div>
                        {expense.note ? (
                          <div className="muted" style={{ fontSize: "12px" }}>
                            {expense.note}
                          </div>
                        ) : null}
                      </td>
                      <td className="muted">{expense.category}</td>
                      <td className="col-right amount">{formatCurrency(expense.amount)}</td>
                      <td className="col-right">
                        <div className="row-actions">
                          {isConfirming ? (
                            <span className="confirm-inline">
                              <span className="confirm-label">Delete?</span>
                              <button
                                type="button"
                                className="btn-link btn-link-danger"
                                disabled={isDeleting}
                                onClick={() => handleDelete(expense._id)}
                              >
                                {isDeleting ? "Deleting..." : "Yes"}
                              </button>
                              <span className="muted">/</span>
                              <button
                                type="button"
                                className="btn-link"
                                disabled={isDeleting}
                                onClick={() => setConfirmId(null)}
                              >
                                No
                              </button>
                            </span>
                          ) : (
                            <>
                              <Link
                                to={`/expenses/${expense._id}/edit`}
                                className="btn-link btn-link-accent"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                className="btn-link btn-link-danger"
                                onClick={() => {
                                  setDeleteError("");
                                  setConfirmId(expense._id);
                                }}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span className="pagination-info num">
              Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
            </span>
            <div className="pagination-buttons">
              <button
                type="button"
                className="btn btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
