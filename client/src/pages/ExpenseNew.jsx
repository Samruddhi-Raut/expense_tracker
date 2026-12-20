import { useNavigate } from "react-router-dom";
import * as expensesApi from "../api/expenses";
import ExpenseForm from "../components/ExpenseForm";

export default function ExpenseNew() {
  const navigate = useNavigate();

  async function handleCreate(payload) {
    await expensesApi.create(payload);
    navigate("/expenses");
  }

  return (
    <section className="form-page">
      <div className="page-header">
        <h1>Add expense</h1>
      </div>
      <ExpenseForm
        submitLabel="Save expense"
        submittingLabel="Saving..."
        onSubmit={handleCreate}
      />
    </section>
  );
}
