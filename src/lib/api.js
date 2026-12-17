// All database reads and writes live here, so components stay simple
// and you can see every query the app makes in one place.
import { supabase } from './supabase'

// Throws if Supabase returned an error, otherwise returns the data.
function unwrap({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}

export async function getCategories() {
  return unwrap(
    await supabase.from('categories').select('id, name, kind, icon').order('name'),
  )
}

// Transactions between two dates (inclusive), newest first.
export async function getTransactions(fromDate, toDate) {
  return unwrap(
    await supabase
      .from('transactions')
      .select('id, amount, kind, occurred_on, note, category_id')
      .gte('occurred_on', fromDate)
      .lte('occurred_on', toDate)
      .order('occurred_on', { ascending: false })
      .order('created_at', { ascending: false }),
  )
}

export async function addTransaction(tx) {
  return unwrap(await supabase.from('transactions').insert(tx).select().single())
}

export async function updateTransaction(id, changes) {
  return unwrap(
    await supabase.from('transactions').update(changes).eq('id', id).select().single(),
  )
}

export async function deleteTransaction(id) {
  unwrap(await supabase.from('transactions').delete().eq('id', id))
}

// ---- Budgets ----

export async function getBudgets() {
  return unwrap(await supabase.from('budgets').select('id, category_id, monthly_limit'))
}

// Insert or update the budget for one category (one budget per category).
export async function saveBudget(categoryId, monthlyLimit) {
  return unwrap(
    await supabase
      .from('budgets')
      .upsert({ category_id: categoryId, monthly_limit: monthlyLimit }, { onConflict: 'user_id,category_id' })
      .select()
      .single(),
  )
}

export async function deleteBudget(id) {
  unwrap(await supabase.from('budgets').delete().eq('id', id))
}

// ---- Savings goals ----

export async function getGoals() {
  return unwrap(
    await supabase
      .from('savings_goals')
      .select('id, name, target_amount, saved_amount, target_date')
      .order('target_date', { nullsFirst: false }),
  )
}

export async function addGoal(goal) {
  return unwrap(await supabase.from('savings_goals').insert(goal).select().single())
}

export async function updateGoal(id, changes) {
  return unwrap(await supabase.from('savings_goals').update(changes).eq('id', id).select().single())
}

export async function deleteGoal(id) {
  unwrap(await supabase.from('savings_goals').delete().eq('id', id))
}

// ---- Tap-to-pay capture ----
// The iPhone Shortcut logs each Apple Pay purchase into pending_payments
// (see supabase/migrations/002_tap_payments.sql). These read and clear it.

export async function getPendingPayments() {
  return unwrap(
    await supabase
      .from('pending_payments')
      .select('id, amount, merchant, card, paid_at')
      .eq('status', 'new')
      .order('paid_at', { ascending: false }),
  )
}

// Mark a pending purchase as handled: 'added' (with the new transaction) or 'dismissed'.
export async function resolvePendingPayment(id, status, transactionId = null) {
  unwrap(
    await supabase
      .from('pending_payments')
      .update({ status, transaction_id: transactionId })
      .eq('id', id),
  )
}

// The category you used last time at this merchant, so we can pre-select it.
export async function guessCategory(merchant) {
  if (!merchant) return null
  const rows = unwrap(
    await supabase
      .from('transactions')
      .select('category_id')
      .eq('kind', 'expense')
      .ilike('note', merchant)
      .order('created_at', { ascending: false })
      .limit(1),
  )
  return rows[0]?.category_id ?? null
}

// Your secret key for the Shortcut. Creates one the first time.
export async function getCaptureKey() {
  const rows = unwrap(await supabase.from('capture_keys').select('key'))
  if (rows.length > 0) return rows[0].key
  return unwrap(await supabase.from('capture_keys').insert({}).select('key').single()).key
}

// Throw away the old key (e.g. if it leaked) and get a new one.
export async function resetCaptureKey() {
  unwrap(await supabase.from('capture_keys').delete().not('user_id', 'is', null))
  return getCaptureKey()
}
