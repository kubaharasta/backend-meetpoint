# MeetPoint - Aplikace pro skupinové plánování akcí

MeetPoint je webová aplikace pro skupinové plánování akcí postavená na mikroservisní architektuře. Umožňuje uživatelům vytvářet skupiny, plánovat akce, hlasovat o termínech a komunikovat přes real-time chat.

## 📋 Obsah

- [Popis projektu](#popis-projektu)
- [Architektura](#architektura)
- [Mikroservisy](#mikroservisy)
- [Technologie](#technologie)
- [Struktura projektu](#struktura-projektu)
- [Instalace a spuštění](#instalace-a-spuštění)
- [API dokumentace](#api-dokumentace)
- [Testování](#testování)
- [Databázová struktura](#databázová-struktura)
- [Autentizace a autorizace](#autentizace-a-autorizace)

## 🎯 Popis projektu

MeetPoint umožňuje uživatelům:

- **Registraci a přihlášení** přes Keycloak OAuth2
- **Vytváření a správu skupin** (např. "Spolužáci", "Parta na pivo", "Fitko")
- **Přidání uživatelů do skupin** a správu členů
- **Vytváření akcí** s více možnými termíny a deadlinem pro hlasování
- **Hlasování o termínech** - každý uživatel může vybrat více termínů, každý maximálně jednou
- **Automatický výběr finálního termínu** po deadlinu (termín s nejvíce hlasy)
- **Real-time chat** v rámci skupin a jednotlivých akcí
- **Úpravu a mazání zpráv** v chatu s okamžitou synchronizací

## 🏗️ Architektura

Projekt je postaven na **mikroservisní architektuře** s následujícími komponenty:

```
┌─────────────┐
│  Frontend   │ (Vue.js 3 + TypeScript)
│  Port: 5173 │
└──────┬──────┘
       │
       ├───► Event Service (Port 5001)
       ├───► Group Service (Port 5002)
       ├───► User Service (Port 5003)
       ├───► Chat Service (Port 5004)
       │
       ▼
┌─────────────┐
│  Keycloak   │ (OAuth2/OpenID Connect)
│  Port: 8080 │
└─────────────┘
       │
       ▼
┌─────────────┐
│   MongoDB   │ (Port 27018)
└─────────────┘
```

## 🔧 Mikroservisy

### 1. **Event Service** (Port 5001)
- **Funkce:** CRUD operace pro akce, hlasování o termínech, výběr finálního data
- **Endpoints:**
  - `GET /events` - Seznam všech akcí
  - `GET /events/:id` - Detail akce
  - `POST /events` - Vytvoření akce (vyžaduje autentizaci)
  - `PUT /events/:id` - Úprava akce (vyžaduje autentizaci)
  - `DELETE /events/:id` - Smazání akce (vyžaduje autentizaci)
  - `POST /events/:id/vote` - Hlasování pro termín (vyžaduje autentizaci)
  - `POST /events/:id/unvote` - Odebrání hlasu (vyžaduje autentizaci)
- **Databáze:** `event_service`

### 2. **Group Service** (Port 5002)
- **Funkce:** CRUD operace pro skupiny, správa členů
- **Endpoints:**
  - `GET /groups` - Seznam všech skupin
  - `GET /groups/:id` - Detail skupiny
  - `POST /groups` - Vytvoření skupiny (vyžaduje autentizaci)
  - `PUT /groups/:id` - Úprava skupiny (vyžaduje autentizaci)
  - `DELETE /groups/:id` - Smazání skupiny (vyžaduje autentizaci)
  - `POST /groups/:id/members` - Přidání člena do skupiny (vyžaduje autentizaci)
  - `DELETE /groups/:id/members/:userId` - Odebrání člena ze skupiny (vyžaduje autentizaci)
- **Databáze:** `group_service`

### 3. **User Service** (Port 5003)
- **Funkce:** Správa uživatelů, synchronizace s Keycloak
- **Endpoints:**
  - `GET /users` - Seznam všech uživatelů (vyžaduje autentizaci)
  - `GET /users/:id` - Detail uživatele (vyžaduje autentizaci)
  - `GET /users/keycloak/:keycloakId` - Uživatel podle Keycloak ID (vyžaduje autentizaci)
  - `GET /auth/me` - Aktuální přihlášený uživatel (vyžaduje autentizaci)
  - `POST /users` - Vytvoření uživatele (vyžaduje autentizaci)
  - `POST /users/sync` - Synchronizace uživatele z Keycloak (vyžaduje autentizaci)
  - `PUT /users/:id` - Úprava uživatele (vyžaduje autentizaci)
  - `DELETE /users/:id` - Smazání uživatele (vyžaduje autentizaci)
- **Databáze:** `user_service`

### 4. **Chat Service** (Port 5004)
- **Funkce:** Real-time chat pomocí WebSocket (Socket.io), ukládání zpráv
- **REST API Endpoints:**
  - `GET /messages/group/:id` - Zprávy pro skupinu
  - `GET /messages/event/:id` - Zprávy pro akci
  - `GET /messages/:id` - Detail zprávy
  - `PUT /messages/:id` - Úprava zprávy (vyžaduje autentizaci)
  - `DELETE /messages/:id` - Smazání zprávy - soft delete (vyžaduje autentizaci)
- **WebSocket Events:**
  - `authenticate` - Autentizace socketu
  - `subscribeToGroup` - Přihlášení k chatu skupiny
  - `unsubscribeFromGroup` - Odhlášení z chatu skupiny
  - `subscribeToEvent` - Přihlášení k chatu akce
  - `unsubscribeFromEvent` - Odhlášení z chatu akce
  - `groupMessage` - Odeslání zprávy do skupiny
  - `eventMessage` - Odeslání zprávy do akce
  - `groupHistory` - Historie zpráv skupiny
  - `eventHistory` - Historie zpráv akce
  - `messageUpdated` - Aktualizace zprávy
  - `messageDeleted` - Smazání zprávy
- **Databáze:** `chat_service`

## 🛠️ Technologie

### Backend
- **Node.js** + **TypeScript**
- **Express.js** - REST API framework
- **Socket.io** - Real-time komunikace (chat)
- **MongoDB** - NoSQL databáze
- **Keycloak** - OAuth2/OpenID Connect autentizace
- **class-validator** + **class-transformer** - Validace a transformace DTO
- **Vitest** + **Supertest** - Testování
- **Swagger/OpenAPI** - API dokumentace

### Frontend
- **Vue.js 3** - Progressive JavaScript framework
- **TypeScript** - Typovaný JavaScript
- **Vue Router** - Routing
- **Pinia** - State management
- **Axios** - HTTP klient
- **Socket.io-client** - WebSocket klient
- **Vite** - Build tool

### DevOps
- **Docker** + **Docker Compose** - Kontejnerizace
- **MongoDB** - Databázový server
- **Keycloak** - Autentizační server

## 📁 Struktura projektu

```
/project-root
├── docker-compose.yaml          # Docker Compose konfigurace
├── README.md                    # Tento soubor
│
├── event-service/               # Mikroservis pro akce
│   ├── src/
│   │   ├── api/                 # REST API
│   │   │   ├── controllers/     # Controllery
│   │   │   └── server.ts        # Express server
│   │   ├── database/            # MongoDB modely a připojení
│   │   ├── middleware/          # Auth, validation, error handling
│   │   ├── services/            # Business logika
│   │   ├── types/               # DTOs a typy
│   │   └── docs/                # Swagger dokumentace
│   ├── test/                    # Integrační testy
│   └── package.json
│
├── group-service/               # Mikroservis pro skupiny
│   └── [stejná struktura jako event-service]
│
├── user-service/                # Mikroservis pro uživatele
│   └── [stejná struktura jako event-service]
│
├── chat-service/                # Mikroservis pro chat
│   ├── src/
│   │   ├── socket/              # Socket.io server
│   │   └── [stejná struktura jako ostatní služby]
│   └── [stejná struktura jako event-service]
│
└── frontend/                    # Vue.js frontend aplikace
    ├── src/
    │   ├── components/          # Vue komponenty
    │   ├── views/               # Stránky
    │   ├── composables/         # Vue composables
    │   ├── router/              # Vue Router
    │   └── assets/              # CSS a statické soubory
    └── package.json
```

## 🚀 Instalace a spuštění

### Předpoklady
- **Docker** a **Docker Compose** nainstalované
- **Node.js** (volitelně pro lokální vývoj)

### Spuštění pomocí Docker Compose

1. **Naklonujte repozitář:**
```bash
git clone <repository-url>
cd wab_projekt
```

2. **Spusťte všechny služby:**
```bash
docker compose up --build
```

Tento příkaz spustí:
- MongoDB na portu `27018`
- Keycloak na portu `8080`
- Event Service na portu `5001`
- Group Service na portu `5002`
- User Service na portu `5003`
- Chat Service na portu `5004`
- Frontend na portu `5173`

3. **Přístup k aplikaci:**
- Frontend: `http://localhost:5173`
- Keycloak Admin Console: `http://localhost:8080` (admin/admin)

### Konfigurace Keycloak

Po spuštění Keycloak je potřeba:

1. Přihlásit se do Admin Console (`http://localhost:8080`)
2. Vytvořit realm `meetpoint`
3. Vytvořit klienta `frontend` pro OAuth2 flow
4. Nastavit redirect URIs pro frontend: `http://localhost:5173/*`

**Poznámka:** Backend služby (`event-service`, `group-service`, `user-service`, `chat-service`) pouze validují JWT tokeny z Keycloak, nepotřebují vlastní klienty. Stačí, aby měly přístup k JWKS endpointu Keycloak pro validaci tokenů.

### Lokální vývoj (bez Docker)

Pro lokální vývoj je potřeba:

1. **Spustit MongoDB:**
```bash
mongod --port 27018
```

2. **Spustit Keycloak** (nebo použít Docker jen pro Keycloak)

3. **Spustit jednotlivé služby:**
```bash
# Event Service
cd event-service
npm install
npm start

# Group Service
cd group-service
npm install
npm start

# User Service
cd user-service
npm install
npm start

# Chat Service
cd chat-service
npm install
npm start

# Frontend
cd frontend
npm install
npm run dev
```

## 📚 API dokumentace

Každá mikroservis má vlastní Swagger dokumentaci dostupnou na:
- Event Service: `http://localhost:5001/api-docs`
- Group Service: `http://localhost:5002/api-docs`
- User Service: `http://localhost:5003/api-docs`
- Chat Service: `http://localhost:5004/api-docs`

### Autentizace

Většina endpointů vyžaduje autentizaci pomocí JWT tokenu z Keycloak. Token se posílá v hlavičce:
```
Authorization: Bearer <token>
```

### Příklady API volání

**Vytvoření skupiny:**
```bash
curl -X POST http://localhost:5002/groups \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Moje skupina",
    "description": "Popis skupiny"
  }'
```

**Vytvoření akce:**
```bash
curl -X POST http://localhost:5001/events \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Společná večeře",
    "description": "Jdeme do restaurace",
    "groupId": "groupId123",
    "dates": ["2025-12-01T18:00:00Z", "2025-12-02T18:00:00Z"],
    "deadline": "2025-11-30T23:59:59Z"
  }'
```

**Hlasování pro termín:**
```bash
curl -X POST http://localhost:5001/events/eventId123/vote \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "optionIndex": 0
  }'
```

## 🧪 Testování

Každá mikroservis má integrační testy napsané pomocí **Vitest** a **Supertest**.

### Spuštění testů

```bash
# Event Service
cd event-service
npm test

# Group Service
cd group-service
npm test

# User Service
cd user-service
npm test

# Chat Service
cd chat-service
npm test
```

### Test coverage

- **Event Service:** 15+ testů pokrývajících všechny CRUD operace a hlasování
- **Group Service:** 15+ testů pokrývajících všechny CRUD operace
- **User Service:** 23+ testů pokrývajících všechny CRUD operace a synchronizaci
- **Chat Service:** 14+ testů pokrývajících základní API operace

Testy pokrývají nejen úspěšné scénáře, ale i chybové stavy (401 Unauthorized, 403 Forbidden, 404 Not Found, 400 Bad Request). Testy používají dedikované testovací databáze (`event-service`, `group-service`, `user-service`, `chat-service`) oddělené od produkčních databází (`event_service`, `group_service`, `user_service`, `chat_service`).

## 💾 Databázová struktura

Projekt používá **MongoDB** s následujícími databázemi:

### `event_service`
- **Collection: `events`**
  ```typescript
  {
    _id: ObjectId,
    title: string,
    description?: string,
    creatorId: string,
    groupId: ObjectId,
    dates: Date[],
    deadline: Date,
    options: [{
      date: Date,
      votes: [{
        userId: string,  // Keycloak UUID
        votedAt: Date
      }]
    }],
    createdAt: Date,
    updatedAt: Date
  }
  ```

### `group_service`
- **Collection: `groups`**
  ```typescript
  {
    _id: ObjectId,
    name: string,
    description?: string,
    creatorId: string,  // Keycloak UUID
    members: string[],  // Keycloak UUIDs
    createdAt: Date,
    updatedAt: Date
  }
  ```

### `user_service`
- **Collection: `users`**
  ```typescript
  {
    _id: ObjectId,
    keycloakId: string,  // Keycloak UUID
    email?: string,
    username?: string,
    firstName?: string,
    lastName?: string,
    name?: string,
    createdAt: Date,
    updatedAt: Date
  }
  ```

### `chat_service`
- **Collection: `messages`**
  ```typescript
  {
    _id: ObjectId,
    content: string,
    userId: string,  // Keycloak UUID
    userName?: string,
    groupId?: ObjectId,
    eventId?: ObjectId,
    createdAt: Date,
    updatedAt: Date,
    deletedAt?: Date  // Soft delete
  }
  ```

## 🔐 Autentizace a autorizace

### Keycloak OAuth2/OpenID Connect

Projekt používá **Keycloak** pro autentizaci a autorizaci:

- **Realm:** `meetpoint`
- **Admin:** `admin` / `admin`
- **Port:** `8080`

**Keycloak vs Backend:** Keycloak slouží výhradně k autentizaci a správě identit. Backend mikroservisy neukládají hesla a neprovádějí login – pouze validují JWT tokeny a pracují s identitou uživatele.

### JWT Token Flow

1. Uživatel se přihlásí přes Keycloak
2. Frontend obdrží `access_token` a `refresh_token`
3. Token se posílá v hlavičce `Authorization: Bearer <token>`
4. Backend služby validují token pomocí Keycloak JWKS endpointu
5. Z tokenu se extrahuje `userId` (Keycloak UUID z `sub` claim)

### Autorizace

- **Vytváření skupin/akcí:** Pouze přihlášení uživatelé
- **Úprava/Smazání:** Pouze tvůrce (creatorId)
- **Hlasování:** Pouze přihlášení uživatelé
- **Chat:** Pouze přihlášení uživatelé

### Bezpečnost

Každá mikroservisa má nastavený CORS policy pouze na povolené originy (frontend). V produkčním prostředí by komunikace probíhala přes HTTPS. Backend služby validují všechny JWT tokeny před zpracováním požadavků.

## 🎨 Frontend funkce

### Hlavní stránka (HomeView)
- Zobrazení všech skupin uživatele
- Drag & drop pro přeskupení skupin
- Vytváření nových skupin
- Rychlý přístup k členům a akcím

### Detail skupiny (GroupDetailView)
- Zobrazení všech akcí ve skupině
- Drag & drop pro přeskupení akcí
- Vytváření nových akcí
- Chat skupiny (přes tlačítko na kartě akce)
- Indikátor nehlasovaných akcí

### Detail akce (EventDetailModal)
- Zobrazení všech termínů s možností hlasování
- Zobrazení hlasů a jmen hlasujících
- Automatické zobrazení finálního termínu po deadlinu
- Deaktivace hlasování po deadlinu

### Chat
- Real-time chat pro skupiny a akce
- Úprava a mazání zpráv (soft delete)
- Zobrazení "(upraveno)" u upravených zpráv
- Datové separátory (první zpráva, po hodině)
- Zprávy smazané zobrazují "Tato zpráva byla smazána"

## 📝 Poznámky k implementaci

### Hlasování
- Uživatel může hlasovat pro více termínů, každý max jednou
- Po deadlinu se automaticky vybere termín s nejvíce hlasy
- Hlasování je deaktivováno po deadlinu
- `userId` v hlasech je Keycloak UUID, ne MongoDB ObjectId

### Chat
- Zprávy se ukládají do MongoDB
- Real-time komunikace přes Socket.io
- Soft delete - smazané zprávy zůstávají v databázi s `deletedAt`
- Úpravy a mazání se okamžitě synchronizují všem klientům

### Validace
- Všechny vstupy jsou validovány pomocí `class-validator`
- DTOs používají `class-transformer` pro transformaci
- Centralizovaná validace v `validation.middleware.ts`

### Testování
- Každá služba má dedikovanou testovací databázi
- Testy používají mock JWT tokeny (`test-{userId}`)
- Testy automaticky čistí databázi před a po spuštění

## 🔧 Environment Variables

### Backend služby
- `PORT` - Port služby (default: 3000)
- `MONGO_URL` - MongoDB connection string
- `MONGO_DB_NAME` - Název databáze
- `CORS_ORIGIN` - Povolené CORS origins
- `KEYCLOAK_BASE_URL` - URL Keycloak serveru
- `KEYCLOAK_REALM` - Název Keycloak realm
- `KEYCLOAK_CLIENT_ID` - Název Keycloak klienta

### Frontend
- `VITE_KEYCLOAK_BASE_URL` - URL Keycloak serveru
- `VITE_KEYCLOAK_REALM` - Název Keycloak realm
- `VITE_KEYCLOAK_CLIENT_ID` - Název Keycloak klienta

## 🚀 Možnosti rozšíření

Projekt je navržen s ohledem na budoucí rozšíření:

- **Notification Service** - Email a push notifikace pro nové zprávy, hlasování, změny akcí
- **Calendar Service** - Export vybraných termínů do Google Calendar nebo jako .ics soubory
- **Role-Based Access Control (RBAC)** - Rozšíření autorizace přes Keycloak role a permissions
- **Rate Limiting** - Ochrana API před zneužitím a DDoS útoky
- **API Gateway / Reverse Proxy** - Centralizované řízení přístupu, load balancing, monitoring
- **Monitoring a Logging** - Centralizované logování a monitoring pomocí nástrojů jako Prometheus, Grafana

## 📄 Licence

ISC

## 👥 Autoři

Projekt vytvořen v rámci akademického projektu.

