import { useCallback, useEffect, useState } from "react";
import * as expensesApi from "../api/expenses";
import { parseApiError } from "../api/client";

const INITIAL_FILTERS = {
  category: "",
  from: "",
  to: "",
  search: "",
  sort: "date_desc",
  page: 1,
  limit: 10,
};

export function useExpenses() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 400);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    let cancelled = false;

    async function fetchExpenses() {
      setLoading(true);
      setError("");

      try {
        const result = await expensesApi.list({
          category: filters.category,
          from: filters.from,
          to: filters.to,
          search: debouncedSearch,
          sort: filters.sort,
          page: filters.page,
          limit: filters.limit,
        });

        if (!cancelled) {
          setExpenses(result.data || []);
          setPagination({
            page: result.page || 1,
            limit: result.limit || 10,
            total: result.total || 0,
            totalPages: result.totalPages || 0,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(parseApiError(err, "Failed to load expenses.").message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchExpenses();

    return () => {
      cancelled = true;
    };
  }, [
    filters.category,
    filters.from,
    filters.to,
    filters.sort,
    filters.page,
    filters.limit,
    debouncedSearch,
    reloadKey,
  ]);

  const updateFilter = useCallback((name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
      page: 1,
    }));
  }, []);

  const setPage = useCallback((page) => {
    setFilters((prev) => ({
      ...prev,
      page,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setDebouncedSearch("");
  }, []);

  const refetch = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  return {
    filters,
    expenses,
    pagination,
    loading,
    error,
    updateFilter,
    setPage,
    resetFilters,
    refetch,
  };
}
