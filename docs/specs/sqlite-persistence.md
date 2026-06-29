# Spec: Persistência de Feedbacks com SQLite

> **Feature:** Migração do armazenamento in-memory para banco de dados SQLite  
> **Status:** Draft  
> **Data:** 2026-02-03

---

## 1. Objetivo

Substituir o armazenamento em memória (in-memory array) por um banco de dados SQLite para garantir persistência dos feedbacks entre reinicializações do servidor.

## 2. Contexto

### Situação Atual
- Os feedbacks são armazenados em um array em memória (`feedbackStore: Feedback[]`)
- Todos os dados são perdidos quando o servidor é reiniciado
- Adequado apenas para MVP/testes, não para produção

### Situação Desejada
- Feedbacks persistidos em banco de dados SQLite
- Dados mantidos entre reinicializações
- Possibilidade de consultas futuras (listagem, filtros, relatórios)

## 3. Stack Tecnológica

| Componente | Tecnologia | Justificativa |
|------------|------------|---------------|
| Banco de Dados | SQLite | Leve, sem servidor externo, ideal para APIs simples |
| Driver Node.js | `better-sqlite3` | Síncrono, performático, tipagem TS nativa |

### Dependências a Adicionar

```json
{
  "dependencies": {
    "better-sqlite3": "^11.0.0"
  },
  "devDependencies": {
    "@types/better-sqlite3": "^7.6.8"
  }
}
```

## 4. Schema do Banco de Dados

### Tabela: `feedbacks`

| Coluna | Tipo | Constraints | Descrição |
|--------|------|-------------|-----------|
| `id` | TEXT | PRIMARY KEY | UUID v4 gerado pela aplicação |
| `content` | TEXT | NOT NULL | Conteúdo do feedback (10-500 chars) |
| `sentiment` | TEXT | NOT NULL, CHECK | Enum: 'POSITIVE', 'NEUTRAL', 'NEGATIVE' |
| `created_at` | TEXT | NOT NULL | ISO-8601 timestamp |

### DDL de Criação

```sql
CREATE TABLE IF NOT EXISTS feedbacks (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  sentiment TEXT NOT NULL CHECK (sentiment IN ('POSITIVE', 'NEUTRAL', 'NEGATIVE')),
  created_at TEXT NOT NULL
);

-- Index para consultas por data (uso futuro)
CREATE INDEX IF NOT EXISTS idx_feedbacks_created_at ON feedbacks(created_at);

-- Index para consultas por sentimento (uso futuro)
CREATE INDEX IF NOT EXISTS idx_feedbacks_sentiment ON feedbacks(sentiment);
```

## 5. Arquitetura Proposta

### Nova Estrutura de Pastas

```
/src
  /controllers
    feedback.controller.ts
  /services
    feedback.service.ts      # Atualizado para usar repository
  /repositories              # NOVO
    feedback.repository.ts   # Camada de acesso a dados
  /database                  # NOVO
    connection.ts            # Configuração e conexão SQLite
    migrations.ts            # Scripts de criação de tabelas
  /types
    feedback.ts
  server.ts
```

### Fluxo de Dados

```
Request → Controller → Service → Repository → SQLite
                         ↓
                   (Validação)
                   (Análise Sentimento)
```

## 6. Contratos e Interfaces

### Interface do Repository

```typescript
// src/repositories/feedback.repository.ts

export interface FeedbackRepository {
  create(feedback: Feedback): Feedback;
  findById(id: string): Feedback | null;
  findAll(): Feedback[];
  count(): number;
}
```

### Configuração do Database

```typescript
// src/database/connection.ts

export interface DatabaseConfig {
  filename: string;  // Path do arquivo .db
  verbose?: boolean; // Log de queries (dev only)
}
```

## 7. Mudanças nos Arquivos Existentes

### 7.1 `src/services/feedback.service.ts`

**Antes:**
```typescript
const feedbackStore: Feedback[] = [];
// ...
feedbackStore.push(feedback);
```

**Depois:**
```typescript
import { feedbackRepository } from '../repositories/feedback.repository.js';
// ...
feedbackRepository.create(feedback);
```

### 7.2 `src/server.ts`

**Adicionar:** Inicialização do banco antes de subir o servidor

```typescript
import { initializeDatabase } from './database/connection.js';

const start = async () => {
  // Inicializar banco de dados
  initializeDatabase();
  
  // ... resto do código
};
```

## 8. Configuração e Ambiente

### Variáveis de Ambiente

| Variável | Default | Descrição |
|----------|---------|-----------|
| `DATABASE_PATH` | `./data/vibe-check.db` | Caminho do arquivo SQLite |

### Estrutura de Diretórios Runtime

```
/vibe-check
  /data                    # NOVO - Criado automaticamente
    vibe-check.db          # Arquivo do banco SQLite
  /src
    ...
```

### `.gitignore` - Adicionar

```
# Database
data/
*.db
*.db-journal
```

## 9. Considerações de Segurança

### Anonimato (Conforme PRD)
- ✅ Manter princípio de não armazenar IP, User-ID ou e-mail
- ✅ Tabela contém apenas: id, content, sentiment, created_at
- ✅ Nenhum dado identificável do usuário

### Proteção do Banco
- Arquivo `.db` não deve ser commitado no repositório
- Em produção, considerar backup periódico
- Permissões de arquivo restritas (644)

## 10. Testes

### Cenários de Teste

| # | Cenário | Resultado Esperado |
|---|---------|-------------------|
| 1 | Criar feedback válido | Salvo no SQLite, retorna 201 |
| 2 | Reiniciar servidor | Feedbacks anteriores persistem |
| 3 | Feedback inválido (<10 chars) | Erro 400, não salva no banco |
| 4 | Consultar todos feedbacks | Lista ordenada por data |

### Configuração de Testes

```typescript
// Usar banco em memória para testes
const testDb = new Database(':memory:');
```

## 11. Plano de Implementação

### Fase 1: Infraestrutura
1. Instalar dependências (`better-sqlite3`, `@types/better-sqlite3`)
2. Criar módulo de conexão (`src/database/connection.ts`)
3. Criar migrations (`src/database/migrations.ts`)

### Fase 2: Camada de Dados
4. Criar repository (`src/repositories/feedback.repository.ts`)
5. Implementar métodos: `create`, `findById`, `findAll`, `count`

### Fase 3: Integração
6. Atualizar `feedback.service.ts` para usar repository
7. Atualizar `server.ts` para inicializar banco
8. Atualizar `.gitignore`

### Fase 4: Validação
9. Testar manualmente (criar feedback, reiniciar, verificar persistência)
10. Documentar mudanças no README

## 12. Critérios de Aceitação

- [ ] Feedbacks são salvos em arquivo SQLite
- [ ] Dados persistem após reinicialização do servidor
- [ ] API mantém compatibilidade (mesmo contrato HTTP)
- [ ] Anonimato é mantido (nenhum dado identificável)
- [ ] Validações existentes continuam funcionando
- [ ] Análise de sentimento continua funcionando

## 13. Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|--------------|---------|-----------|
| Corrupção do arquivo .db | Baixa | Alto | Implementar backups |
| Problemas de concorrência | Baixa | Médio | SQLite tem WAL mode |
| Incompatibilidade better-sqlite3 com Node | Baixa | Alto | Verificar versões compatíveis |

## 14. Referências

- [better-sqlite3 Documentation](https://github.com/WiseLibs/better-sqlite3)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [PRD - VibeCheck](../core/prd.md)
- [SDD - VibeCheck](../core/sdd.md)
