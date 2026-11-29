# EX5 — Internacionalização do Aplicativo Mobile

Aplicativo Expo (React Native) com português (Brasil), inglês e espanhol. Ele serve de base ao EX7: o EX7 reaproveita esta pasta (módulo `src/i18n`, tema e componentes) e acrescenta login, listagem e formulários que consomem a API do EX4.

> O enunciado do EX5 diz que o app do EX7 é a base. Como os exercícios seguem a ordem do PDF, aqui a internacionalização foi construída primeiro, em um app mínimo, e o EX7 parte dele. O resultado final é o mesmo: o app do EX7 tem todos os recursos de i18n deste exercício.

## Como executar

Requer Node.js 20 ou superior e o app **Expo Go** no celular (ou um emulador Android/iOS).

```
npm install
npm start
```

Escaneie o QR Code com o Expo Go. Para testar os idiomas, mude o idioma do aparelho (Configurações do sistema) e volte ao app, ou use a tela **Idioma** dentro do app. Para gerar um APK, use o EAS Build (`npx eas build -p android --profile preview`) depois de configurar uma conta Expo.

Verificação das traduções (mesmas chaves nos três idiomas e nenhuma chave usada no código sem tradução):

```
npm run verificar-i18n
```

## Como funciona

| Requisito | Onde |
|---|---|
| Mínimo de 2 idiomas | `src/i18n/locales/pt.json`, `en.json`, `es.json` |
| Mecanismo próprio da plataforma | i18next + react-i18next + `expo-localization` (equivalente Expo/React Native ao `strings.xml` do Android) |
| Detecção automática do idioma do aparelho | `idiomaDoAparelho()` em `src/i18n/index.js`; ao voltar para o app, a opção "Automático" relê o idioma do sistema |
| Troca manual nas configurações | tela `src/screens/ConfigScreen.js` (Automático, Português, English, Español), salva em AsyncStorage |
| Todos os textos traduzidos | telas, botões, mensagens de validação, alerta (`Alert.alert`), títulos de navegação e plural (`itens_one` e `itens_other`) |
| Nome do aplicativo traduzido | `native-locales/*.json` ligados em `app.json` (`locales`): "Clientes Fatec" em português e espanhol, "Fatec Clients" em inglês; o plugin do Expo gera `values-b+en/strings.xml` etc. no Android e `InfoPlist.strings` no iOS |
| Formatação regional | `src/i18n/formatos.js`, com `Intl` |

Exemplos de formatação (mesmo valor em cada idioma):

| Idioma | Data | Número | Moeda (BRL) |
|---|---|---|---|
| Português (Brasil) | 26/10/2026 | 1.234.567,891 | R$ 1.234,56 |
| English | 10/26/2026 | 1,234,567.891 | R$1,234.56 |
| Español | 26/10/2026 | 1.234.567,891 | 1234,56 BRL |

A moeda é sempre o real (BRL) porque o dado é um valor em reais; só a apresentação segue a região. Os textos exatos (por exemplo, o símbolo no espanhol) dependem dos dados de localização do Hermes no aparelho e podem diferir um pouco da tabela, que foi calculada no Node.

## Prints para a entrega

Grave um vídeo curto ou tire prints da tela inicial e da tela Idioma com o aparelho em cada idioma, mostrando também o nome do app na lista de aplicativos (precisa de um build, não aparece no Expo Go).
