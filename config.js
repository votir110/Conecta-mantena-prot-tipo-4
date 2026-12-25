// Só a URL e a chave anon/publishable podem vir aqui. Nunca a service_role.
const CONFIG = { SUPABASE_URL: 'https://fnsezapafdhoupvcapye.supabase.co', SUPABASE_ANON_KEY: 'sb_publishable_jkPeoMBUK5KsPpeYgdyF3w_FN9VSmwe', VAPID_PUBLIC_KEY: 'BHf78I0mTuao8F2dtjjzIBW-V56aXF5CmAXHhMiI98No_aQ72JpP_Wx4KUZ7bAxY_EVgoXRgKVNoTEXWzirSheI' };
// Painel sem login: liberado apenas no seu computador, oculto no site publicado.
const ADMIN_ON = ['localhost', '127.0.0.1', ''].includes(location.hostname);
