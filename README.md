# Controle Financeiro e Estoque

Sistema de controle financeiro e estoque para a loja: cadastro de produtos (custo/venda/estoque),
vendas em PIX/dinheiro/cartão/fiado (com parcelas, juros e telefone para cobrança) e dashboard com
gráficos. Cada usuário tem seu próprio catálogo de produtos, vendas e fiado — totalmente isolado dos
demais. Um administrador cadastra os e-mails dos usuários; cada um define a própria senha no primeiro
login.

Stack: Next.js (App Router) + TypeScript + Prisma/SQLite + Tailwind + Recharts, tudo em um único
container (sem Postgres/Redis separados).

## Desenvolvimento local

```bash
npm install
npx prisma migrate dev     # cria/atualiza o banco local (prisma/dev.db)
npx prisma db seed         # cria o admin (jp.garbeline@gmail.com, sem senha ainda)
npm run dev                # http://localhost:3000
```

No primeiro acesso, entre com `jp.garbeline@gmail.com` em `/login` — como ainda não tem senha, o
sistema pede para definir uma. Depois disso, use `/usuarios` (menu do admin) para cadastrar os
e-mails dos demais usuários; cada um define a própria senha da mesma forma no primeiro login deles.

## Deploy no EasyPanel

**Por que essa configuração é a mais econômica:** o app roda em **1 único container** ("App" no
EasyPanel, a partir do `Dockerfile` deste repositório) com **SQLite** como banco — um arquivo dentro
de um volume, sem processo de banco separado. Isso evita rodar "Compose" com múltiplos containers
(app + Postgres + Redis), que consome bem mais memória e CPU do que este caso de uso realmente
precisa. Um plano pequeno (1 vCPU / 512MB–1GB RAM) já é suficiente.

Passo a passo:

1. **Suba este repositório** para o GitHub/GitLab (ou outro Git que o EasyPanel acesse).
2. No EasyPanel, crie um novo serviço do tipo **App** (não "Compose") apontando para o repositório —
   ele detecta o `Dockerfile` automaticamente.
3. **Volume**: monte um volume em `/app/data` (é onde o banco SQLite fica salvo — sem isso, os dados
   somem a cada novo deploy).
4. **Variáveis de ambiente**:
   - `DATABASE_URL=file:/app/data/prod.db`
   - `ADMIN_EMAIL=jp.garbeline@gmail.com`
   - `NODE_ENV=production`
   - `RESEND_API_KEY=<chave da API do Resend>` — usada para enviar o e-mail de "esqueci minha
     senha" (link em `/reset-password`). Sem ela, o link é apenas logado no console do
     container em vez de enviado — útil em dev, não em produção.
   - `EMAIL_FROM=Triade Performance <contato@performancetriade.com.br>` — remetente exibido no
     e-mail de redefinição de senha.
5. **Porta**: o container expõe a porta `3000` (padrão detectado pelo EasyPanel).
6. **Domínio**: adicione `vendas.performancetriade.com.br` nas configurações de domínio do serviço e
   ative o SSL automático (Let's Encrypt) do próprio EasyPanel.
7. Clique em **Deploy**. Na primeira subida, o container aplica as migrations do banco e garante a
   conta do admin automaticamente (via `docker-entrypoint.sh`) — nada precisa ser rodado manualmente.
8. Acesse `https://vendas.performancetriade.com.br/login`, entre com `jp.garbeline@gmail.com` e
   defina a senha. Depois, cadastre os demais usuários em **Usuários**.

### Backup

Como o banco é um arquivo SQLite dentro do volume `/app/data`, faça backup periódico desse volume
(o EasyPanel permite baixar/copiar volumes, ou agende um `cp` do arquivo `prod.db` para outro lugar).

### Crescendo além do SQLite

Se um dia o volume de vendas/usuários justificar um banco gerenciado, basta trocar `DATABASE_URL`
para uma string do Postgres e instalar `@prisma/adapter-pg` — o resto do código (Prisma) não muda.
Não é necessário migrar para isso agora.
