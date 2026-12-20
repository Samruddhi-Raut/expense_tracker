import { useState } from "react";
import { Link } from "react-router-dom";
import { parseApiError } from "../api/client";
import { EXPENSE_CATEGORIES } from "../utils/constants";
import { todayInputDate, toInputDate } from "../utils/format";

function validateClient(values) {
  const errors = {};
  const trimmedTitle = values.title.trim();

  if (!trimmedTitle) {
    errors.title = "Title is required";
  } else if (trimmedTitle.length < 2 || trimmedTitle.length > 100) {
    errors.title = "Title must be between 2 and 100 characters";
  }

  const parsedAmount = Number(values.amount);
  if (values.amount === "" || values.amount === null || values.amount === undefined) {
    errors.amount = "Amount is required";
  } else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10000000) {
    errors.amount = "Amount must be greater than 0 and at most 10000000";
  }

  if (!EXPENSE_CATEGORIES.includes(values.category)) {
    errors.category = "Select a valid category";
  }

  const maxDate = todayInputDate();
  if (!values.date) {
    errors.date = "Date is required";
  } else if (values.date > maxDate) {
    errors.date = "Date cannot be in the future";
  }

  if (values.note && values.note.trim().length > 300) {
    errors.note = "Note cannot exceed 300 characters";
  }

  return errors;
}

export default function ExpenseForm({
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
}) {
  const maxDate = todayInputDate();

  const [title, setTitle] = useState(() => initialValues?.title || "");
  const [amount, setAmount] = useState(() =>
    initialValues?.amount !== undefined ? String(initialValues.amount) : ""
  );
  const [category, setCategory] = useState(
    () => initialValues?.category || EXPENSE_CATEGORIES[0]
  );
  const [date, setDate] = useState(() =>
    initialValues?.date ? toInputDate(initialValues.date) : maxDate
  );
  const [note, setNote] = useState(() => initialValues?.note || "");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const clientErrors = validateClient({ title, amount, category, date, note });
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const payload = {
        title: title.trim(),
        amount: Math.round(Number(amount) * 100) / 100,
        category,
        date,
        note: note.trim(),
      };
      await onSubmit(payload);
    } catch (err) {
      const parsed = parseApiError(err, "Unable to save expense.");
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {error && !Object.keys(fieldErrors).length ? (
        <div className="alert" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="expense-title">Title</label>
          <input
            id="expense-title"
            type="text"
            className={`input ${fieldErrors.title ? "input-error" : ""}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            required
          />
          {fieldErrors.title ? (
            <span className="field-error">{fieldErrors.title}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="expense-amount">Amount (INR)</label>
          <input
            id="expense-amount"
            type="number"
            step="0.01"
            min="0.01"
            max="10000000"
            className={`input num ${fieldErrors.amount ? "input-error" : ""}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {fieldErrors.amount ? (
            <span className="field-error">{fieldErrors.amount}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="expense-category">Category</label>
          <select
            id="expense-category"
            className={`select ${fieldErrors.category ? "input-error" : ""}`}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {fieldErrors.category ? (
            <span className="field-error">{fieldErrors.category}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="expense-date">Date</label>
          <input
            id="expense-date"
            type="date"
            max={maxDate}
            className={`input num ${fieldErrors.date ? "input-error" : ""}`}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          {fieldErrors.date ? (
            <span className="field-error">{fieldErrors.date}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="expense-note">Note (optional)</label>
          <textarea
            id="expense-note"
            className={`textarea ${fieldErrors.note ? "input-error" : ""}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
          />
          {fieldErrors.note ? (
            <span className="field-error">{fieldErrors.note}</span>
          ) : null}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? submittingLabel : submitLabel}
          </button>
          <Link to="/expenses" className="btn">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
