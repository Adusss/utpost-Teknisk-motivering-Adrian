# Utpost

Plattform för friluftsdestinationer. Redaktionella guider, användarnas egna turer och bilder.

## Kom igång

Det finns två sätt att köra Utpost, båda med Docker Compose:

- [Sätt 1: Allt i Docker](#sätt-1-allt-i-docker) – fungerar överallt, bara Docker behövs.
- [Sätt 2: Utveckling med hot reload](#sätt-2-utveckling-med-hot-reload) – databaserna i Docker, appen på din dator för snabb utveckling.

### Sätt 1: Allt i Docker

#### Krav

- [Docker](#docker)

Ingen Node behövs på datorn – Node-versionen är låst i imagerna.

```bash
docker compose up --build -d
docker compose exec api npm run seed
```

| Tjänst  | URL                                |
| ------- | ---------------------------------- |
| Vue     | `http://127.0.0.1:3001`            |
| API     | `http://127.0.0.1:3001/api/health` |
| GraphQL | `http://127.0.0.1:3001/graphql`    |

Stäng ner med `docker compose down`. `docker compose down -v` raderar även databaserna.

#### Klientimagerns storlek

Efter att klienten byggdes om med en multi-stage Dockerfile och Nginx minskade imagen:

| Mätning      |   Före |   Efter |
| ------------ | -----: | ------: |
| Disk usage   | 731 MB | 73,9 MB |
| Content size | 180 MB |   21 MB |

Det motsvarar cirka 87 % mindre disk usage och 85 % mindre content size. Mätt med `docker image ls utpost-client`.

> [!NOTE]
> Ändringar i koden syns inte förrän du bygger om: `docker compose up --build -d`.

### Sätt 2: Utveckling med hot reload

#### Krav

- [Docker](#docker)
- Node 22.18 eller nyare

```bash
docker compose up -d postgres mongo
npm ci
npm run seed
npm run dev
```

`npm run dev` startar API:et, Vue-appen och React-appen:

| Tjänst | URL                     | Status           |
| ------ | ----------------------- | ---------------- |
| Vue    | `http://localhost:3001` | Aktiv (portas)   |
| React  | `http://localhost:3000` | Legacy, fasas ut |
| API    | `http://localhost:4000` | Aktiv            |

Postgres nås på `localhost:5433` och MongoDB på `localhost:27017`.

> [!NOTE]
> Seeding är inte deterministisk och det finns inget designerat testkonto just nu.

> [!IMPORTANT]
> React-versionen är read-only och accepterar inte ändringar. All ny utveckling sker i Vue-appen.

### Verifikation

Vi har ett workflow som körs på alla pull requests till main, se [pipeline](./docs/pipeline.md).

Verifiera att allt fungerar lokalt innan du pushar:


```bash
npm run lint && \
npm run typecheck && \
npm run format:check && \
npm run test && \
npm run build
```

Du kan formattera koden med:

```bash
npm run format
```

> [!NOTE]
> Pipelinen kontrollerar bara Vue-porten just nu. Ändringar i React-appen kommer nekas oavsett. Undvik att ändra API:et innan pipelinen kontrollerar det också.

### Migrering av turer och mätpunkter till MongoDB

Migreringen läser turer och mätpunkter från Postgres och skriver ett MongoDB-dokument per tur. Postgres-data behålls för verifiering.

Kör lokalt från repots rot i PowerShell:

```powershell
$env:MONGO_URL = 'mongodb://localhost:27017/utpost'
npm run migrate:logs
npm run migrate:logs
```

På macOS/Linux:

```sh
export MONGO_URL=mongodb://localhost:27017/utpost
npm run migrate:logs
npm run migrate:logs
```

Med Docker Compose:

```sh
docker compose up --build -d postgres mongo api
docker compose exec api npm run migrate:logs
docker compose exec api npm run migrate:logs
```

Dokumenten fanns redan i MongoDB före den första körningen.

Första körningen:

```text
Postgres: 200 turer, 5850 mätpunkter
MongoDB: 0 nya dokument, 200 fanns redan
Dokument i collectionen tours: 200
```

Andra körningen:

```text
Postgres: 200 turer, 5850 mätpunkter
MongoDB: 0 nya dokument, 200 fanns redan
Dokument i collectionen tours: 200
```

## Struktur

| Katalog   | Stack                           | Status           |
| --------- | ------------------------------- | ---------------- |
| `api/`    | Express + Postgres (Drizzle)    | Aktiv            |
| `web/`    | React + Vite                    | Legacy, fasas ut |
| `client/` | Vue + Vite                      | Aktiv (portas)   |
| `shared/` | Typ kontrakt för API och klient | Aktiv            |

## Deploy

Vi har just nu inget deployat och inget flöde för att distribuera appen.

## Branchstrategi

GitHub Flow, den är enkel att förstå, ser till att vi utgår från samma kod och minimerar branch-relaterat arbete. Det här är bra för ett litet team som levererar konstant. GitHub Flow är flexibel och vi kan öka antalet deploy-miljöer vid behov utan mer komplexitet i arbetsflödet.

## Working agreement

- Om du behöver hjälp, hamnar efter eller missar ett möte, kontakta gruppmedlemmarna.
- Koddiskussion i GitHub, övrig kontakt och planering i Discord.
- Träffas på skolan måndag och tisdag för att bli klara med veckans uppgifter.
- Om vi är klara på plats på tisdag, lämna in tillsammans, annars välj ut en som kan lämna in på kvällen.
- PR: ska klara CI, följ template och länka till issues.
- PR: vid review, lägg en kommentar på PR:et och be om ändringar eller förtydligande om nödvändigt.
- PR: den som approvar mergar. Ingen merge medan någon håller på att reviewa eller har bett om ändringar.
- Börja och avsluta dagen med att reviewa öppna pull requests.
- Skapa issues och milestone för checkpoints, dela upp i subissues om det behövs.
- Det du arbetar på måste ha en issue och du måste vara assigned till den. Skapa en issue om det behövs.

## Docker

Appen behöver Docker för att köra databaserna, och i sätt 1 hela appen.

Du behöver antingen:

- **Docker Desktop** — grafiskt program för Windows/Mac, installera från [docker.com](https://www.docker.com/products/docker-desktop/).
- **Docker Engine + docker compose** — CLI för Linux, om du hellre kör allt i terminalen.

## Images

CI-pipelinen bygger två Docker-images:

- **API** – Express-applikationen.
- **Client** – Vue-applikationen som serveras med Nginx.

Images byggs automatiskt när en pull request skapas mot `main`. Vid pull requests byggs images, men publiceras inte.

När ändringar pushas till `main` publiceras images till GitHub Container Registry (GHCR).

Images får följande taggar:

| Tagg           | Beskrivning                                     |
| -------------- | ----------------------------------------------- |
| `sha-<commit>` | Unik tagg kopplad till en specifik commit.      |
| `latest`       | Senaste versionen från standardbranchen `main`. |

Image-namn:

- `ghcr.io/<owner>/<repo>-api:<tag>`
- `ghcr.io/<owner>/<repo>-client:<tag>`

Detta CI-flöde bygger och publicerar images, men distribuerar inte applikationen till någon server.

## Mätningar

### N+1

| Frågans namn                             | Före                                             | Efter                                  |
| ---------------------------------------- | ------------------------------------------------ | -------------------------------------- |
| `query ToursWithUsers{tours {user{id}}}` | `[api] graphql ToursWithUsers: 51 databasfrågor` | `[api] graphql Turer: 2 databasfrågor` |

Efter: DataLoader i `Tour.user` (#126). Mätt 2026-11-25 med `query Turer { tours { id title user { displayName } } }`.

Bevisat av ett test: första testet i `api/src/graphql/server.test.js` kräver högst 2 databasfrågor. Med M4:s resolver tillbaka (en fråga per tur) blir det rött: `AssertionError: expected 51 to be less than or equal to 2`.
