import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as expensesApi from "../api/expenses";
import { parseApiError } from "../api/client";
import ExpenseForm from "../components/ExpenseForm";

export default function ExpenseEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [expense, setExpense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadExpense() {
      setLoading(true);
      setError("");

      try {
        const data = await expensesApi.getById(id);
        if (!cancelled) {
          setExpense(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err, "Failed to load expense.").message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadExpense();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  async function handleUpdate(payload) {
    await expensesApi.update(id, payload);
    navigate("/expenses");
  }

  return (
    <section className="form-page">
      <div className="page-header">
        <h1>Edit expense</h1>
      </div>

      {loading ? (
        <div className="state-box muted">Loading expense...</div>
      ) : error ? (
        <div className="alert" role="alert">
          <span>{error}</span>
          <div className="row-actions">
            <button type="button" className="btn btn-sm" onClick={retry}>
              Retry
            </button>
            <Link to="/expenses" className="btn btn-sm">
              Back
            </Link>
          </div>
        </div>
      ) : !expense ? (
        <div className="state-box">
          <p className="muted">Expense not found.</p>
          <Link to="/expenses" className="text-link">
            Back to expenses
          </Link>
        </div>
      ) : (
        <ExpenseForm
          initialValues={expense}
          submitLabel="Update expense"
          submittingLabel="Updating..."
          onSubmit={handleUpdate}
        />
      )}
    </section>
  );
}
