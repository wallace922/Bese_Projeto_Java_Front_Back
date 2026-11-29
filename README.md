# 🚀 Sistema Tesouraria (BESE) - Monorepo Front & Back

Este repositório unifica o **Backend (Java / Spring Boot)** e o **Frontend (React / Vite / TypeScript)** do Sistema de Tesouraria (BESE).

---

## 📁 Estrutura do Repositório

```text
Bese_Projeto_Java_Front_Back/
├── Bese_Projeto/           # API Backend (Spring Boot, Java 21, JPA/Hibernate, Flyway, MySQL)
├── Front_Bese_Projeto/     # Aplicação Web Frontend (React, Vite, TypeScript, Tailwind CSS)
├── .gitignore              # Configuração global do Git (proteção contra vazamentos de senhas e arquivos temporários)
└── README.md               # Documentação principal do projeto
```

---

## 🛠️ Tecnologias Utilizadas

### Backend (`Bese_Projeto/`)
- **Linguagem:** Java 21 (obrigatório — `pom.xml` define `java.version=21`)
- **Framework:** Spring Boot 3
- **Persistência & BD:** Spring Data JPA, Hibernate, MySQL
- **Migrações:** Flyway Migration (`src/main/resources/db/migration`, `V0__baseline.sql` → `V11`)
- **Segurança & Auth:** Spring Security, JWT (JSON Web Token), BCrypt, rate-limit (Bucket4j), revogação de token no logout, CPF/CNPJ cifrados em repouso (AES-256/GCM + índice HMAC)
- **Gerenciador de Build:** Maven (usando `mvnw` wrapper, não precisa instalar o Maven)

### Frontend (`Front_Bese_Projeto/`)
- **Framework & Build:** React + Vite
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS + PostCSS
- **Requisições HTTP:** Axios
- **Ícones & Componentes:** Lucide React / Componentes customizados

---

## ⚙️ Pré-requisitos

Antes de iniciar, certifique-se de ter instalado em sua máquina:
- **Java JDK 21** (obrigatório — versões diferentes quebram o build/Lombok)
- **Node.js** (≥ 20.19 ou ≥ 22.12, exigido pelo Vite 8) e **npm**
- **MySQL Server 8** rodando localmente ou via container Docker
- **Git**

---

## 🚀 Como Executar o Projeto (máquina nova, do zero)

### 1. Banco de Dados MySQL — criar database + usuário com permissão

> ⚠️ Não crie tabelas na mão: o Flyway cria tudo sozinho no primeiro boot (`V0__baseline.sql` → `V11`). O banco precisa existir **vazio** e o usuário precisa de `GRANT` — sem isso o boot falha com `Access denied ... 1044`.

Conecte como `root` e rode:
```sql
CREATE DATABASE IF NOT EXISTS tesouraria CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'usuario_app'@'localhost' IDENTIFIED BY 'troque_esta_senha';
GRANT ALL PRIVILEGES ON tesouraria.* TO 'usuario_app'@'localhost';
FLUSH PRIVILEGES;
```

> 💡 `localhost` ≠ `127.0.0.1` no MySQL. Se a `DB_URL` usar `localhost`, o grant precisa ser para `'usuario'@'localhost'`.

---

### 2. Backend (Java Spring Boot)

1. Acesse a pasta do backend (**importante:** todos os comandos abaixo partem daqui, pois o `.env` é lido a partir deste diretório):
   ```bash
   cd Bese_Projeto
   ```

2. **Crie o arquivo `.env` dentro de `Bese_Projeto/`** (mesma pasta do `pom.xml`). Os nomes das chaves precisam ser **exatamente** estes (maiúsculas com underline — `jwt.secret` minúsculo **não** funciona):
   ```properties
   DB_URL=jdbc:mysql://localhost:3306/tesouraria
   DB_USERNAME=usuario_app
   DB_PASSWORD=troque_esta_senha
   JWT_SECRET=troque_por_uma_frase_longa_com_mais_de_32_letras_e_numeros_123
   CORS_ALLOWED_ORIGINS=http://localhost:5173
   CRYPTO_KEY=gere_com_openssl_rand_hex_32_e_cole_aqui
   ```
   Gere a chave com: `openssl rand -hex 32`

   | Variável | Descrição | Regras |
   | :--- | :--- | :--- |
   | `DB_URL` | URL do Banco de Dados | Aponta para a database criada no passo 1 |
   | `DB_USERNAME` / `DB_PASSWORD` | Credenciais do MySQL | Iguais às do `CREATE USER` acima |
   | `JWT_SECRET` | Segredo que assina os tokens JWT | **Mínimo 32 caracteres**, só letras/números (evite `\| & ? * : ;`, que quebram o arquivo) |
   | `CORS_ALLOWED_ORIGINS` | Origem do frontend liberada | URL exata onde o `npm run dev` roda (sem `/` no final) |
   | `CRYPTO_KEY` | Chave da criptografia de CPF/CNPJ em repouso (AES-256 + HMAC) | **64 hex de `openssl rand -hex 32`**. **Nunca troque em banco com dados** (invalida tudo cifrado) e nunca comite |

   Alternativa sem arquivo: exportar no terminal antes de subir (`export DB_USERNAME=...` etc.).

3. Suba o servidor (**pare com `Ctrl+C` e suba de novo a cada mudança no `.env`** — ele só é lido no boot):
   ```bash
   ./mvnw spring-boot:run
   ```
   * No Windows: `mvnw.cmd spring-boot:run`
   * O Backend estará acessível em: `http://localhost:8080`
   * No primeiro boot o Flyway aplica `V0 → V11` e o Hibernate valida o schema (`ddl-auto=validate`, ele não cria nada).

> 🔐 **CPF/CNPJ cifrados:** o banco guarda `cpf`/`cnpj` cifrados (AES-256/GCM) + colunas de índice `cpf_hash`/`cnpj_hash` (HMAC, só para busca exata). O login funciona por igualdade de hash — o valor nunca é descriptografado para comparar. Linhas antigas em claro se auto-migram no primeiro uso. **Nunca troque a `CRYPTO_KEY` com dados no banco** (perde-se o acesso a tudo cifrado) e o `/admin` exibe CPF mascarado (`***.***.***-35`).

> 📝 **Contrato dos PUTs:** atualizações usam `PUT /API/.../{id}` e o registro resolvido precisa ser o mesmo da URL (divergência → `400`). Criações/edições gravam `created_by`/`updated_by` com o id do usuário logado (trilha de auditoria, `V9`).

### 2.1 Por trás de proxy reverso (nginx) — obrigatório em produção

Sem isso, rate-limit e auditoria enxergam sempre o IP do proxy (5 logins errados bloqueiam a empresa toda). O backend já vem com `server.forward-headers-strategy=native`; falta o proxy enviar os headers e o firewall fechar a porta:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```
* **Firewall:** a porta 8080 **não pode** ser pública — só o proxy fala com o app. Conexão direta com `X-Forwarded-For` falsificado só é ignorada se vier de fora das faixas confiáveis; com a porta exposta, qualquer cliente burla o rate-limit.
* **Como conferir:** após subir atrás do proxy, as linhas `AUDIT_LOGIN_SUCCESS ... ip=...` precisam mostrar IPs variados de clientes. Se aparecer sempre o mesmo IP (o do proxy), o header não está chegando.

### 3. Criar o primeiro usuário ADMIN (banco novo não tem login)

> ⚠️ O banco nasce **sem nenhum usuário** e só `ADMIN` pode criar usuários — ou seja, sem este passo ninguém consegue logar. Use este seed **somente em ambiente local/dev** e troque a senha em seguida.

Com o backend já subido uma vez (tabelas criadas), rode no MySQL:
```sql
INSERT INTO `user` (name, cpf, password, role)
VALUES ('Administrador', '11144477735', '$2b$10$A3fx7fqPXBVACLti4CXEAOvAzib8I7SXIlh0DkOVz6rJLIDm3EXLy', 'ADMIN');
```
* Login: CPF `11144477735` / senha `Trocar@123` (hash BCrypt, custo 10 — igual ao do app).
* O CPF é cifrado + indexado automaticamente no **primeiro login** (transição de linhas legadas) — não edite as colunas `cpf`/`cpf_hash` na mão.
* Após logar, crie seu usuário real em `/admin` e **delete ou troque a senha deste seed**.

---

### 4. Frontend (React / Vite)

1. Abra um novo terminal na raiz e acesse a pasta do frontend:
   ```bash
   cd Front_Bese_Projeto
   ```

2. Instale as dependências da aplicação:
   ```bash
   npm install
   ```

3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
   * O Frontend estará acessível em: `http://localhost:5173`

> ⚠️ A URL da API é lida da variável de ambiente `VITE_API_URL` (arquivo `.env.example` na raiz do frontend). Se o backend estiver em outra máquina/host, ajuste o valor de `VITE_API_URL` e rode `npm run dev` de novo. Em produção, use HTTPS (o cookie de sessão exige canal seguro).

---

## 🧰 Solução de problemas comuns (erros já vistos neste projeto)

| Erro (último `Caused by` do log) | Onde está | O que fazer |
| :--- | :--- | :--- |
| `Could not resolve placeholder 'JWT_SECRET'` | `.env` ausente, com nome de chave errado ou app iniciado fora de `Bese_Projeto/` | Conferir `Bese_Projeto/.env` com as 6 chaves em maiúsculo; rodar a partir de `Bese_Projeto/`; restart completo |
| `CRYPTO_KEY ausente ou curta` (fail-fast no boot) | Falta a 6ª variável no `.env` | Gerar com `openssl rand -hex 32` e adicionar `CRYPTO_KEY=...` (nunca reutilize a de outra base) |
| `Access denied for user ... 1044` | Falta `GRANT` no MySQL | Rodar o bloco `GRANT ALL PRIVILEGES ON tesouraria.*` do passo 1 (senha igual ao `DB_PASSWORD`) |
| `Access denied ... 1045` | Senha errada | Conferir `DB_PASSWORD` vs senha do `CREATE USER` |
| Flyway `V1 ... 1824 Failed to open table 'payment_note'` | Banco criado antes da `V0__baseline.sql` existir | Este projeto já inclui a `V0`; em banco novo não acontece. Se acontecer, o banco está em estado antigo — recrie vazio |
| Flyway `Checksum mismatch` / `Detected failed migration` | Arquivo de migration editado após rodar, ou migration falha registrada | Em dev com banco descartável: recriar o banco vazio e subir de novo. **Nunca** marque `success=1` na mão no `flyway_schema_history` |
| Hibernate `Schema-validation: missing column [x]` | Coluna fora do padrão snake_case no banco | As migrations oficiais já seguem o padrão; acontece se alguma tabela foi criada manualmente |
| Frontend `Network Error` / `CORS` | `CORS_ALLOWED_ORIGINS` divergente ou `baseURL` apontando p/ host errado | Alinhar `CORS_ALLOWED_ORIGINS` com a URL do `npm run dev` (sem barra final) |

---

## 📦 Deploy em produção (não use o modo dev no servidor)

`./mvnw spring-boot:run` (com DevTools) e `npm run dev` (Vite dev, sem headers) são **só para desenvolvimento**. Em produção:

**Backend — rodar o jar:**
```bash
cd Bese_Projeto
./mvnw package -DskipTests
java -jar target/tesouraria-0.0.1-SNAPSHOT.jar
```
* Rode como serviço (systemd) com as envs de produção (`DB_*`, `JWT_SECRET` e `CRYPTO_KEY` novos e só seus, `COOKIE_SECURE=true`). O DevTools se desativa sozinho fora do `run`.
* Rollback: guarde o jar anterior; para voltar, pare o serviço e suba o jar antigo.

**Frontend — servir a build pelo nginx:**
```bash
cd Front_Bese_Projeto
npm run build   # gera dist/
```
```nginx
server {
    listen 443 ssl;
    server_name seu-dominio;

    root /caminho/para/Front_Bese_Projeto/dist;
    index index.html;

    # Segurança
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # API no mesmo domínio (evita CORS): ajuste a porta conforme o backend
    location /API/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # SPA: qualquer rota cai no index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```
* Faça a troca em **janela de manutenção**: pare dev (`run`/`dev`), suba jar + nginx, teste login → cadastrar NP → buscar → `/admin`, só então libere.
* Como conferir no servidor: `ps aux | grep java` (tem que mostrar `java -jar`, nunca `spring-boot:run`) e `curl -i https://seu-dominio` (tem que trazer os headers acima).

---

## 🔒 Boas Práticas de Segurança

- **NUNCA** comite arquivos com senhas de produção, arquivos `.env` com dados sensíveis ou segredos JWT em texto puro.
- O arquivo `.gitignore` na raiz deste projeto está configurado para ignorar automaticamente:
  - Artefatos de compilação (`target/`, `dist/`, `node_modules/`)
  - Configurações locais de IDE (`.vscode/`, `.idea/`)
  - Chaves privadas e variáveis de ambiente (`.env`, `*.pem`, `*.key`)
