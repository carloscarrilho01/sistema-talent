# Sistema de Gestão de Parcerias Comerciais — talent.rh × Denys

## Visão geral
Portal web para a talent.rh registrar indicações do Denys, acompanhar o funil de vendas e projeto, e calcular/pagar comissões com total transparência.

## Stack
- **Framework**: Next.js 15 (App Router, TypeScript)
- **Banco / Auth / Storage**: Supabase (Postgres + RLS + Storage)
- **UI**: Tailwind CSS 3 (paleta bege quente, fonte Geist/system-ui)
- **Formulários**: React Hook Form + Zod
- **E-mails**: Resend + React Email
- **Testes**: Vitest
- **Deploy**: Vercel

## Comandos principais
```bash
npm run dev        # servidor de desenvolvimento (localhost:3000)
npm run build      # build de produção
npm run test       # vitest run (testes unitários)
npm run lint       # eslint
```

## Perfis de usuário
- **admin** (talent.rh): controle total — valida indicações, move etapas, registra contratos, marca pagamentos
- **parceiro** (Denys): cria indicações, vê tudo que é dele (indicações, contratos, comissões)

## Regras de negócio críticas
- Comissão: faixa sobre valor bruto total do contrato (não progressiva)
  - Até R$ 5.000 → 15%
  - R$ 5.001–10.000 → 15%
  - R$ 10.001–20.000 → 20%
  - R$ 20.001–40.000 → 25%
  - Acima R$ 40.000 → 30%
- Repasse em 2x: 50% quando entrada é recebida, 50% quando saldo é recebido
- Janela de 12 meses: conta a partir da **assinatura do 1º contrato** com aquele cliente
- Bloqueio de CNPJ duplicado em indicações
- Só indicação validada pelo admin gera repasse

## Estrutura de pastas
```
src/
  app/
    (auth)/login/          # página de login
    (dashboard)/           # rotas protegidas
      layout.tsx           # sidebar + header
      dashboard/           # painel com KPIs
      indicacoes/          # lista, nova, detalhe
      extrato/             # extrato de comissões
      configuracoes/       # admin: faixas, parceiros
    api/                   # route handlers
  components/
    ui/                    # Button, Input, Badge, Card, Modal…
    indicacoes/            # componentes do módulo
    contratos/
    repasses/
    dashboard/
  lib/
    supabase/              # client.ts (browser) + server.ts (SSR)
    comissoes.ts           # calcularFaixa(), dentroJanela()
    emails/                # templates React Email
    validacoes.ts          # schemas Zod compartilhados
  types/index.ts           # tipos TypeScript do domínio
supabase/migrations/       # SQL migrations numeradas (001_, 002_…)
```

## Variáveis de ambiente necessárias
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
NEXT_PUBLIC_APP_URL=
```

## Convenções de código
- Server Components por padrão; `'use client'` só quando necessário (formulários, interatividade)
- API routes usam service role key (Supabase) para operações privilegiadas
- RLS no banco garante isolamento — nunca confiar só na UI
- `lib/comissoes.ts` é uma função pura testável (sem dependências de banco)
- Datas sempre no fuso de São Paulo (America/Sao_Paulo), formato dd/MM/yyyy
- Valores monetários em centavos no banco (integer), formatados em R$ na UI

## Testes
```
src/__tests__/comissoes.test.ts   # testes de calcularFaixa() — todas as faixas + edge cases
```

## Regra de versionamento — OBRIGATÓRIO
Toda alteração feita no projeto, sem exceção, deve ser commitada e enviada ao repositório remoto imediatamente após a conclusão:

```bash
git add <arquivos alterados>
git commit -m "descrição clara do que foi feito"
git push
```

- Não acumular múltiplas alterações sem commit
- Cada correção ou feature deve ter seu próprio commit
- Repositório remoto: https://github.com/carloscarrilho01/sistema-talent.git (branch master)
