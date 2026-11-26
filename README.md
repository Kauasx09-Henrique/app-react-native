<div align="center">

# NexoTempo Mobile

**Jornada registrada. Confiança comprovada.**

Aplicativo mobile de ponto eletrônico **REP-P** em conformidade com a **Portaria MTP nº 671/2021**, construído com arquitetura **Offline-First**, validação geográfica (**Geofencing**) e interface **iOS Liquid Glass**.

<p>
  <img src="https://img.shields.io/badge/React_Native-0.76+-132A3A?style=for-the-badge&logo=react&logoColor=5EEAD4" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-SDK_52+-087F8C?style=for-the-badge&logo=expo&logoColor=FFFFFF" alt="Expo" />
  <img src="https://img.shields.io/badge/Portaria_671-REP--P-F4B942?style=for-the-badge&logoColor=132A3A" alt="Portaria 671" />
  <img src="https://img.shields.io/badge/Architecture-Offline--First-132A3A?style=for-the-badge" alt="Offline-First" />
</p>

</div>

---

## Visão Geral

O **NexoTempo** resolve o registro de jornada em campo, modelo híbrido ou presencial sem depender de conectividade constante nem abrir mão de rastreabilidade jurídica. O aplicativo unifica a operação do **colaborador** e a gestão do **administrador/RH** em um único app, adaptando automaticamente a navegação conforme o perfil retornado pelo token JWT.

### Destaques de Engenharia

- **Arquitetura Offline-First com Idempotência:** marcações realizadas sem internet são gravadas em fila local isolada por usuário (`AsyncStorage`) com `client_id` único e timestamp do dispositivo, evitando duplicidades durante o reenvio automático em ordem cronológica (FIFO).
- **Geofencing Local + Anti-Fraude:** os locais permitidos ficam em cache no aparelho para calcular a distância em metros via **fórmula de Haversine** mesmo offline, bloqueando registros quando há detecção de **Mock Location** (GPS simulado).
- **Roteamento Baseado em Perfil (RBAC):** o endpoint unificado `/auth/login` identifica contas `COLABORADOR`, `ADMIN`, `RH` e `EMPRESA`, abrindo direto o fluxo correto e permitindo que gestores alternem entre o painel administrativo e o próprio ponto.
- **Interface iOS Liquid Glass:** superfícies translúcidas (`BlurView`), reflexos especulares (`LinearGradient`), orbes luminosos animados em segundo plano, tipografia `Inter` com dígitos tabulares e notificações flutuantes customizadas.

---

## Telas e Fluxos

### 1. Autenticação e Recuperação de Senha (`LoginScreen`)
- Login unificado para funcionários e contas de empresa em uma única interface.
- Validação visual com feedback háptico/animado (*shake* no card em credenciais inválidas) e alertas em vidro fosco.
- **Reset de senha em 2 etapas:** bottom-sheet translúcido para solicitar código temporário de 6 dígitos (expiração de 15 minutos) e redefinir a senha com criptografia no servidor.

### 2. Ponto do Colaborador (`HomeScreen`)
- **Relógio em tempo real** com alternância automática de indicador (`HORÁRIO OFICIAL` / `HORÁRIO LOCAL (OFFLINE)`).
- **Sugestão inteligente de batida:** seleciona automaticamente a próxima etapa esperada (*Entrada → Intervalo → Retorno → Saída*).
- **Card de status GPS:** exibe distância exata até o local autorizado mais próximo, raio configurado, precisão em metros e botão de atualização manual.
- **Justificativa fora do raio:** modal translúcido obrigatório para registrar o motivo auditável quando a marcação ocorre fora do perímetro.
- **Banner de sincronização:** exibido apenas offline ou quando há registros pendentes, permitindo acompanhamento e reenvio manual além da sincronização automática via `NetInfo` e `AppState`.
- **Extrato diário:** histórico das batidas do dia com horário, selo de validação (`GPS OK`, `Fora`, `Offline`), número sequencial **NSR** e prévia do hash **SHA-256**.

### 3. Painel Administrativo (`AdminScreen`)
Disponível automaticamente para contas `EMPRESA`, `ADMIN` e `RH`:
- **Geral:** KPIs operacionais (colaboradores ativos, registros do dia, alertas fora do raio, locais cadastrados) e feed em tempo real das últimas marcações.
- **Equipe:** cadastro de novos colaboradores com vínculo automático aos locais da empresa, ativação/desativação rápida de acesso e atalho de 1 toque para emitir o espelho em PDF.
- **Locais:** cadastro de zonas de geofencing com captura direta de latitude e longitude pelo GPS atual do dispositivo.
- **PDF (Portaria 671):** geração e download de Espelho de Ponto oficial filtrado por colaborador e período (*Mês Atual*, *Mês Anterior*, *7 Dias* ou intervalo manual).

> **Previews:** adicione as capturas de tela em `assets/screenshots/` para exibir a galeria abaixo no GitHub.

| Login & Reset de Senha | Registro de Ponto (Colaborador) | Painel Administrativo & PDF |
| :---: | :---: | :---: |
| ![Login](assets/screenshots/login.png) | ![Home](assets/screenshots/home.png) | ![Admin](assets/screenshots/admin.png) |

---

## Arquitetura de Sincronização Offline

```mermaid
flowchart TD
    A[Colaborador toca em Registrar Ponto] --> B{GPS valido e sem Mock?}
    B -- Nao --> C[Bloqueia registro e exibe Toast]
    B -- Sim --> D{Fora do raio permitido?}
    D -- Sim --> E[Modal de Justificativa]
    D -- Nao --> F[Gera payload com client_id e timestamp]
    E --> F
    F --> G{Dispositivo Online?}
    G -- Sim --> H[POST /ponto/registrar]
    H -- Sucesso --> I[Atualiza extrato com NSR e SHA-256]
    H -- Erro de Rede --> J[Enfileira no AsyncStorage]
    G -- Nao --> J
    J --> K[Exibe na lista com selo Offline]
    K --> L[NetInfo / AppState detecta conexao]
    L --> M[Sincronizacao FIFO idempotente]
    M --> I
```

---

## Design System

| Token | Hex | Aplicação |
|---|---|---|
| **Deep Space / Navy** | `#07131D` / `#132A3A` | Fundo principal e base institucional |
| **Teal Primary** | `#087F8C` / `#0EA5A4` | Botões primários, estados ativos e perímetro válido |
| **Amber Highlight** | `#F4B942` | Alertas, justificativas fora do raio e ações administrativas |
| **Glass Surface** | `rgba(19, 42, 58, 0.34)` | Cartões `BlurView` com borda especular `rgba(255, 255, 255, 0.2)` |
| **Tipografia** | `Inter` | Regular, Medium, SemiBold, Bold (`tabular-nums` para horários) |

---

## Estrutura do Projeto

| Caminho | Responsabilidade |
|---|---|
| `App.js` | Bootstrap de fontes, restauração de sessão JWT e roteamento por perfil (`Login`, `Home`, `Admin`) |
| `src/components/GlassCard.js` | Cartão reutilizável com `BlurView` e gradiente especular Liquid Glass |
| `src/components/NexoLogo.js` | Logotipo vetorial responsivo da marca |
| `src/components/toastConfig.js` | Templates de notificações flutuantes em estilo translúcido |
| `src/screens/LoginScreen.js` | Autenticação unificada e bottom-sheet animado de redefinição de senha |
| `src/screens/HomeScreen.jsx` | Relógio, geofencing, anti-mock GPS, justificativas e fila offline |
| `src/screens/AdminScreen.js` | Dashboard gerencial, gestão de equipe, cadastro de locais GPS e exportação PDF |
| `src/services/api.js` | Cliente HTTP centralizado com tratamento padronizado de respostas |
| `src/services/offlineQueue.js` | Fila persistente no `AsyncStorage`, cache de locais e sincronização FIFO |
| `src/utils/` | Funções auxiliares e utilitários geoespaciais |
| `src/theme/theme.js` | Tokens de cor, tipografia e raios de borda |

---

## Contrato de Endpoints Consumidos

| Método | Rota | Finalidade |
|---|---|---|
| `POST` | `/auth/login` | Login unificado (Colaborador, Admin, RH e Empresa) |
| `POST` | `/auth/esqueci-senha` | Geração do código de 6 dígitos para reset |
| `POST` | `/auth/resetar-senha` | Validação do código e atualização da senha |
| `GET` | `/ponto/hoje` | Extrato diário do colaborador autenticado |
| `POST` | `/ponto/registrar` | Registro de ponto online ou sincronização offline idempotente |
| `GET` | `/locais` | Listagem de zonas de geofencing autorizadas |
| `GET` | `/admin/dashboard` | Métricas, equipe, locais e últimos registros da empresa |
| `POST` | `/admin/funcionarios` | Cadastro de novo colaborador |
| `PATCH` | `/admin/funcionarios/:id/status` | Ativação ou bloqueio de acesso |
| `POST` | `/admin/locais` | Criação de novo local permitido com coordenadas GPS |
| `GET` | `/admin/espelho-pdf` | Emissão de Espelho de Ponto em PDF (Portaria 671) |

---

## Stack Tecnológica

- **Core:** React Native, Expo
- **UI & Motion:** `expo-blur`, `expo-linear-gradient`, `Animated API`, `lucide-react-native`, `@expo-google-fonts/inter`, `react-native-toast-message`
- **Hardware & Offline:** `expo-location`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`

---

## Executando Localmente

### Pré-requisitos
- **Node.js 18+**
- **Expo Go** instalado no dispositivo iOS ou Android
- **NexoTempo API** rodando na mesma rede Wi-Fi

### Passo a passo

1. Clone o repositório e instale as dependências:
```bash
git clone [https://github.com/Kauasx09-Henrique/nexotempo-app.git](https://github.com/Kauasx09-Henrique/nexotempo-app.git)
cd nexotempo-app
npm install
```

2. Defina o IPv4 local da API em `src/services/api.js`:
```javascript
export const API_URL = 'http://SEU_IPV4_LOCAL:3333';
```

3. Inicie o Metro Bundler:
```bash
npx expo start --go -c
```

4. Escaneie o QR Code no aplicativo **Expo Go**.

---

## Autor

Desenvolvido por **Kauã Henrique** — [GitHub](https://github.com/Kauasx09-Henrique)