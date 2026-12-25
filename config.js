// Só a URL e a chave anon/publishable podem vir aqui. Nunca a service_role.
const CONFIG = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '' };
// Painel sem login: liberado apenas no seu computador, oculto no site publicado.
const ADMIN_ON = ['localhost', '127.0.0.1', ''].includes(location.hostname);
