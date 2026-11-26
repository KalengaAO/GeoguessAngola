# Configurar o início de sessão com Google

Este guia descreve a integração do início de sessão com Google no frontend. O
backend já disponibiliza `POST /api/account/google/`, que recebe uma credencial
Google e devolve os tokens JWT da aplicação. O botão e a integração React ainda
têm de ser implementados.

## 1. Configurar o cliente Google

No Google Cloud Console:

1. Abra **Google Auth Platform** e configure a aplicação.
2. Crie um cliente OAuth do tipo **Web application**.
3. Em **Authorized JavaScript origins**, adicione as origens exactas onde o
   frontend vai correr, por exemplo:
   - Desenvolvimento: `http://localhost:5173`
   - Produção: `https://o-teu-dominio.ao`
4. Copie o **Client ID**. Não é necessário criar nem expor um client secret para
   o fluxo de credencial do Google Identity Services usado neste guia.

Não inclua caminhos como `/login` nas origens autorizadas. Se o domínio de
produção mudar, actualize também a configuração no Google Cloud.

## 2. Definir as variáveis de ambiente

Crie `frontend/.env.local` (este ficheiro é ignorado pelo Git) e acrescente:

```env
VITE_GOOGLE_CLIENT_ID=o-teu-client-id.apps.googleusercontent.com
```

O frontend já define `VITE_API_URL=/api` em `.env`; mantenha esse valor se o
frontend e a API forem servidos pelo mesmo domínio/proxy. Se a API estiver
noutro domínio, configure `VITE_API_URL` com a URL base apropriada.

Configure o mesmo Client ID no ambiente do backend como
`GOOGLE_OAUTH_CLIENT_ID`. O backend usa-o para validar que a credencial foi
emitida para esta aplicação. Reinicie o Vite depois de alterar variáveis `VITE_`.

> Os valores `VITE_*` ficam incluídos no código enviado ao browser. O Client ID
> pode ser público; nunca coloque um client secret ou outra credencial privada
> numa variável `VITE_*`.

## 3. Adicionar o botão Google

Carregue o Google Identity Services no HTML principal, em `index.html`:

```html
<script src="https://accounts.google.com/gsi/client" async defer></script>
```

No componente de login/registo, inicialize `google.accounts.id` com
`import.meta.env.VITE_GOOGLE_CLIENT_ID` e mostre o botão com
`google.accounts.id.renderButton(...)`. A função de retorno do Google recebe a
credencial de ID em `response.credential`.

Envie **apenas essa credencial** ao backend. Não envie nem use como prova de
identidade o nome, email ou outros dados fornecidos separadamente pelo browser.

## 4. Trocar a credencial por tokens da aplicação

Adicione uma função ao serviço de autenticação, por exemplo em
`src/services/authService.js`, que faça:

```js
const response = await api.post("/account/google/", { credential });
setAuthTokens(response.data);
```

Como o `api` usa `VITE_API_URL=/api`, o pedido vai para
`/api/account/google/`. A resposta contém `access` e `refresh`, no mesmo formato
usado pelo início de sessão normal.

Integre essa função no `AuthProvider` para actualizar o estado de autenticação e
carregar o perfil através de `GET /account/profile/`, tal como acontece no
método `login`. Depois, redireccione o utilizador para a área autenticada.

## 5. Comportamento e validação

- No primeiro início de sessão Google, o backend cria a conta e o perfil.
- Se já existir uma conta com o mesmo email, o backend responde com `409`; a
  ligação automática não é permitida. O utilizador deve entrar na conta
  existente pelo método habitual.
- Uma credencial inválida, expirada ou com email não verificado é rejeitada.
- Antes de testar, aplique as migrações do backend com
  `python manage.py migrate`.
- Teste localmente em `http://localhost:5173` e confirme que essa origem está
  autorizada no Google Cloud. Configure e teste também a origem de produção.
