import bcrypt from 'bcryptjs';
import { getSupabase } from '../lib/supabase.js';
import { config } from '../config.js';
import { generateToken } from '../middleware/auth.js';

export async function seedAdmin(): Promise<void> {
  const supabase = getSupabase();
  const { data: existing } = await supabase.from('admins').select('id').limit(1);

  if (existing && existing.length > 0) return;

  const passwordHash = await bcrypt.hash(config.admin.password, 12);
  const { error } = await supabase.from('admins').insert({
    email: config.admin.email,
    password_hash: passwordHash,
  });

  if (error) {
    console.error('Failed to seed admin:', error.message);
  } else {
    console.log(`Admin seeded: ${config.admin.email}`);
  }
}

export async function loginAdmin(email: string, password: string) {
  const supabase = getSupabase();
  const { data: admin, error } = await supabase
    .from('admins')
    .select('*')
    .eq('email', email)
    .single();

  if (error || !admin) {
    throw Object.assign(new Error('Invalid email or password'), { status: 401 });
  }

  const valid = await bcrypt.compare(password, admin.password_hash);
  if (!valid) {
    throw Object.assign(new Error('Invalid email or password'), { status: 401 });
  }

  const token = generateToken({ adminId: admin.id, email: admin.email });
  return { token, admin: { id: admin.id, email: admin.email } };
}

export async function getAdminProfile(adminId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('admins')
    .select('id, email, created_at')
    .eq('id', adminId)
    .single();

  if (error || !data) throw Object.assign(new Error('Admin not found'), { status: 404 });
  return data;
}
