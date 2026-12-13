/** Cabeçalhos com login da Defesa Civil: a rota /ia/resumir não é pública. */
export async function cabecalhos(apiUrl: string) {
  const resposta = await fetch(`${apiUrl}/api/auth/admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.ADMIN_EMAIL ?? 'defesacivil@exemplo.com',
      senha: process.env.ADMIN_SENHA ?? 'nupdec-local',
    }),
  });
  if (!resposta.ok) throw new Error(`Login falhou: ${resposta.status}`);
  const { token } = (await resposta.json()) as { token: string };
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}
