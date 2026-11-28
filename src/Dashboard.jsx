import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'

const emptyForm = { amount: '', category: '', expense_date: '', note: '' }

export default function Dashboard({ session }) {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadExpenses()
  }, [])

  async function loadExpenses() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setExpenses(data)
    }
    setLoading(false)
  }

  const total = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    [expenses],
  )

  function startEdit(expense) {
    setEditingId(expense.id)
    setForm({
      amount: String(expense.amount),
      category: expense.category,
      expense_date: expense.expense_date,
      note: expense.note || '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const payload = {
      amount: Number(form.amount),
      category: form.category.trim(),
      expense_date: form.expense_date,
      note: form.note.trim() || null,
    }

    let resultError
    if (editingId) {
      const { error } = await supabase
        .from('expenses')
        .update(payload)
        .eq('id', editingId)
      resultError = error
    } else {
      const { error } = await supabase
        .from('expenses')
        .insert({ ...payload, user_id: session.user.id })
      resultError = error
    }

    setSaving(false)

    if (resultError) {
      setError(resultError.message)
      return
    }

    cancelEdit()
    loadExpenses()
  }

  async function handleDelete(id) {
    if (!confirm('Delete this expense?')) return
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (error) {
      setError(error.message)
      return
    }
    loadExpenses()
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Expense Tracker</h1>
        <div className="dashboard-header-right">
          <span className="user-email">{session.user.email}</span>
          <button className="link-button" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <section className="summary-card">
        <span>Total</span>
        <strong>${total.toFixed(2)}</strong>
      </section>

      <section className="form-card">
        <h2>{editingId ? 'Edit expense' : 'Add expense'}</h2>
        <form className="expense-form" onSubmit={handleSubmit}>
          <label>
            Amount
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </label>

          <label>
            Category
            <input
              type="text"
              required
              placeholder="e.g. Groceries"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </label>

          <label>
            Date
            <input
              type="date"
              required
              value={form.expense_date}
              onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
            />
          </label>

          <label className="note-field">
            Note
            <input
              type="text"
              placeholder="optional"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </label>

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add expense'}
            </button>
            {editingId && (
              <button type="button" className="secondary-button" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {error && <p className="auth-error">{error}</p>}

      <section className="list-card">
        <h2>Your expenses</h2>
        {loading ? (
          <p>Loading...</p>
        ) : expenses.length === 0 ? (
          <p className="empty-state">No expenses yet. Add your first one above.</p>
        ) : (
          <table className="expense-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Note</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td>{e.expense_date}</td>
                  <td>{e.category}</td>
                  <td className="note-cell">{e.note}</td>
                  <td>${Number(e.amount).toFixed(2)}</td>
                  <td className="row-actions">
                    <button className="link-button" onClick={() => startEdit(e)}>
                      Edit
                    </button>
                    <button className="link-button danger" onClick={() => handleDelete(e.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
