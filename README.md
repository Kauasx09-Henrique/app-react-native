# NexoTempo — App Mobile (REP-P)

> **Jornada registrada. Confiança comprovada.**

Aplicativo mobile de ponto eletrônico desenvolvido em **React Native (Expo)** em conformidade com a **Portaria MTP nº 671/2021 (REP-P)**. Projetado com arquitetura **Offline-First**, validação de geolocalização por **Geofencing (Haversine)**, proteção contra GPS simulado (*Mock Location*) e interface moderna inspirada no padrão **iOS Liquid Glass**.

---

## Identidade Visual

A interface utiliza superfícies translúcidas com desfoque nativo (`BlurView`), iluminação ambiental animada e alto contraste para leitura rápida em campo:

| Token | Cor | Uso principal |
|---|---|---|
| **Navy** | `#132A3A` | Base institucional e profundidade do tema escuro |
| **Teal** | `#087F8C` | Ações principais, validação de perímetro e foco |
| **Amber** | `#F4B942` | Alertas, justificativas fora do raio e destaques administrativos |
| **Tipografia** | `Inter` | Regular, Medium, SemiBold e Bold com `tabular-nums` no relógio |

---

## Telas e Funcionalidades

### 1. Login e Recuperação de Senha (`LoginScreen`)
Porta de entrada unificada para colaboradores, gestores e contas de empresa:
- **Autenticação Unificada (`/auth/login`):** identifica automaticamente se a conta pertence a um colaborador (`COLABORADOR`), gestor (`ADMIN` / `RH`) ou conta matriz (`EMPRESA`), direcionando para a interface correspondente.
- **Feedback Visual e Animações:** entrada escalonada dos elementos, iluminação ambiente pulsante, efeito *shake* no card em caso de erro e notificações via **Toast Alerts em Liquid Glass**.
- **Redefinição de Senha em 2 Etapas:** bottom-sheet translúcido para solicitação de código temporário de 6 dígitos (validade de 15 minutos) e criação de nova senha criptografada.

### 2. Registro de Ponto do Colaborador (`HomeScreen`)
Tela principal de operação diária com foco em velocidade, segurança e resiliência sem internet:
- **Relógio Oficial em Tempo Real:** exibição em alta legibilidade com dígitos tabulares e indicação dinâmica de status (`HORÁRIO OFICIAL` ou `HORÁRIO LOCAL (OFFLINE)`).
- **Seletor Inteligente de Marcação:** alternância entre *Entrada*, *Intervalo*, *Retorno* e *Saída* com sugestão automática da próxima batida do dia.
- **Geofencing e Anti-Fraude:** cálculo de distância em metros pela fórmula de Haversine comparada aos locais permitidos da empresa e bloqueio automático quando detectado *Mock Location* (GPS falso).
- **Justificativa Fora do Raio:** abertura automática de modal translúcido para registro de justificativa auditável quando o colaborador está fora do perímetro autorizado.
- **Arquitetura Offline-First:**
  - Cache local dos locais permitidos no `AsyncStorage` para manter o geofencing ativo sem internet.
  - Fila persistente por usuário com chave de idempotência (`client_id`) e registro do timestamp exato do dispositivo.
  - Monitoramento de conectividade via `NetInfo` e ciclo de vida do app (`AppState`) com sincronização automática em ordem cronológica (FIFO) assim que o sinal retorna.
- **Extrato Diário:** listagem das marcações do dia exibindo horário, tipo, status de GPS/Offline, **NSR** e prévia do hash **SHA-256**.

### 3. Painel Administrativo (`AdminScreen`)
Ambiente exclusivo carregado automaticamente para perfis `EMPRESA`, `ADMIN` e `RH` (com botão de alternância rápida para **Meu Ponto** quando o administrador também registra jornada):
- **Aba Geral:** cartões de indicadores (colaboradores ativos, registros hoje, alertas fora do raio e locais ativos) e feed em tempo real das últimas marcações da empresa.
- **Aba Equipe:** listagem de colaboradores, cadastro com vínculo automático aos locais da empresa, ativação/desativação rápida de acesso e atalho direto para emissão de PDF.
- **Aba Locais:** gerenciamento de áreas de geofencing com formulário capaz de capturar a latitude e longitude atuais diretamente do GPS do aparelho.
- **Aba PDF (Portaria 671):** emissão e download de **Espelho de Ponto Eletrônico em PDF** filtrado por colaborador e período (*Mês Atual*, *Mês Anterior*, *7 Dias* ou intervalo personalizado), contendo dados do empregador, colaborador, NSR, status de GPS e hash criptográfico SHA-256.

---

## Arquitetura do Projeto

```text
nexotempo-app/
├── App.js                          # Roteamento por perfil, carregamento de fontes e sessão
├── src/
│   ├── components/
│   │   ├── GlassCard.js            # Componente base de vidro translúcido (BlurView + LinearGradient)
│   │   ├── NexoLogo.js             # Marca vetorial da NexoTempo
│   │   └── toastConfig.js          # Alertas flutuantes customizados em estilo Liquid Glass
│   ├── screens/
│   │   ├── LoginScreen.js          # Autenticação unificada e fluxo de reset de senha
│   │   ├── HomeScreen.jsx          # Marcação de ponto, GPS, geofencing e fila offline
│   │   └── AdminScreen.js          # Gestão de equipe, locais, métricas e exportação PDF
│   ├── services/
│   │   ├── api.js                  # Cliente HTTP centralizado da API NexoTempo
│   │   └── offlineQueue.js         # Fila offline, cache de locais e sincronização idempotente
│   └── theme/
│       └── theme.js                # Paleta de cores, tipografia e raios de borda
└── package.json
```

---

## Tecnologias Utilizadas

- **React Native** & **Expo**
- **expo-location** (geolocalização de alta precisão e detecção de *Mock Location*)
- **expo-blur** & **expo-linear-gradient** (estética iOS Liquid Glass)
- **@react-native-async-storage/async-storage** (sessão JWT, cache de locais e fila offline)
- **@react-native-community/netinfo** (detecção de conectividade e sincronização automática)
- **@expo-google-fonts/inter** (tipografia oficial)
- **lucide-react-native** (iconografia)
- **react-native-toast-message** (notificações não bloqueantes)

---

## Como Executar Localmente

### Pré-requisitos
- Node.js 18+
- Aplicativo **Expo Go** instalado no iOS ou Android
- API **NexoTempo** em execução na mesma rede Wi-Fi

### Instalação e Execução

1. Clone o repositório e instale as dependências:
   ```bash
   git clone [https://github.com/SEU_USUARIO/nexotempo-app.git](https://github.com/SEU_USUARIO/nexotempo-app.git)
   cd nexotempo-app
   npm install
   ```

2. Configure o endereço IPv4 da API no arquivo `src/services/api.js`:
   ```javascript
   export const API_URL = 'http://SEU_IPV4_LOCAL:3333';
   ```

3. Inicie o servidor de desenvolvimento do Expo:
   ```bash
   npx expo start --go -c
   ```

4. Escaneie o QR Code no terminal utilizando o aplicativo **Expo Go**.