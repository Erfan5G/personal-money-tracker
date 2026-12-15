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
