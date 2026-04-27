/**
 * Authentication Middleware — Bearer Token Verification
 * Extracts and validates JWT from the Authorization header using Supabase Admin.
 */

export function createAuthGuard(supabaseAdmin) {
  return async function authGuard(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: 'Missing bearer token.' });
    }

    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    req.user = user;
    return next();
  };
}

/**
 * Profile helpers — extracted from the old monolithic auth.mjs
 */
export async function getProfile(supabaseAdmin, userId) {
  const { data, error } = await supabaseAdmin.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
}

export async function syncProfile(supabaseAdmin, userId, values) {
  const { data, error } = await supabaseAdmin.from('profiles').update(values).eq('id', userId).select('*').single();
  if (error) throw error;
  return data;
}

export async function addTransaction(supabaseAdmin, entry) {
  const { error } = await supabaseAdmin.from('transactions').insert(entry);
  if (error) throw error;
}
