# EX7 — Aplicação Mobile consumindo a API

App Expo (React Native) que consome a API do EX4. Parte do app do EX5, portanto já tem toda a internacionalização (português, inglês e espanhol, detecção do idioma do aparelho, troca manual e nome do app traduzido).

## Como executar

Requer Node.js 20 ou superior e o app **Expo Go** no celular (ou um emulador).

1. Suba a API do EX4 no computador:

```
cd ../ex4-api
npm install
npm start
```

2. Suba o app:

```
npm install
npm start
```

3. Escaneie o QR Code com o Expo Go (celular e computador na mesma rede Wi-Fi) e entre com `admin@fatec.local` e `admin123`.

**Endereço da API.** O app descobre sozinho o IP do computador a partir do servidor do Expo e usa a porta 3000. Se precisar fixar outro endereço, use uma destas opções (em ordem de prioridade):

- variável de ambiente: `EXPO_PUBLIC_API_URL=http://192.168.0.10:3000 npm start`
- `extra.apiUrl` em `app.json`
- no emulador Android, `http://10.0.2.2:3000`

**APK.** Com uma conta Expo: `npx eas build -p android --profile preview` (perfil já configurado em `eas.json`). O build libera tráfego HTTP em texto puro (`usesCleartextTraffic`) apenas porque a API do trabalho roda sem HTTPS; em produção, use HTTPS e remova essa permissão.

## Requisitos do enunciado

| Requisito | Onde |
|---|---|
| Android, Flutter ou React Native | React Native com Expo |
| Telas: login, listagem, detalhe e formulário de inclusão/alteração | `src/screens/LoginScreen.js`, `ListaScreen.js`, `DetalheScreen.js`, `FormScreen.js` (e `ConfigScreen.js` para o idioma) |
| Chamadas assíncronas sem travar a interface | `src/api/http.js` usa `fetch` com `async/await`, tempo limite de 15 s e `AbortController`; as telas mostram indicadores enquanto esperam |
| Token guardado de forma local e segura e enviado nas requisições | `src/auth/AuthContext.js` usa `expo-secure-store` (Keychain no iOS e Keystore no Android); `src/api/clientes.js` envia `Authorization: Bearer`; sessão vencida ou recusada pela API (401) volta ao login e apaga o token e o cache |
| Ausência de internet e erros da API | `@react-native-community/netinfo` avisa "Sem conexão"; falha de rede, tempo esgotado, 404, 409, 400 e 5xx viram mensagens traduzidas (`chaveDeErro` em `src/api/http.js`) |
| Lista adequada e indicador de carregamento | `FlatList` com rolagem infinita (15 por página), puxar para atualizar, `ActivityIndicator` e pesquisa |
| Diferencial: cache local para consulta offline | `src/cache/clientesCache.js` guarda cada página consultada em `AsyncStorage`; sem conexão a lista mostra os dados salvos com a data. O cache é apagado ao sair |

Validação de CPF/CNPJ, CEP, telefone e datas usa o mesmo módulo do EX3/EX4 (`src/utils/validacao.js`), com máscaras de digitação. O campo de data segue a região: DD/MM/AAAA em português e espanhol, MM/DD/YYYY em inglês.

## Testes automatizados

```
npm test
```

São 12 testes com Jest, jest-expo e React Native Testing Library, rodando o app inteiro contra um servidor falso que imita a API: validação do login, token em armazenamento seguro, idioma do aparelho e troca manual, listagem, paginação, pesquisa, modo offline com cache, API fora do ar, cadastro com duplicidade, detalhe, edição, exclusão com confirmação e sessão expirada. Para conferir as traduções: `npm run verificar-i18n`.

## Prints para a entrega

Grave um vídeo curto mostrando: login, lista, pesquisa, detalhe, cadastro com erros e com sucesso, edição, exclusão, a lista com a API desligada (cache e mensagem) e a troca de idioma.
