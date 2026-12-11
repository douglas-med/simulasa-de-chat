import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://oblggepturzzxrvggumx.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Q7_wQGIxElHPF71fdXbHWA_Vxasl1Qv';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
