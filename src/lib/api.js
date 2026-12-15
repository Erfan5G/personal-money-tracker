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
