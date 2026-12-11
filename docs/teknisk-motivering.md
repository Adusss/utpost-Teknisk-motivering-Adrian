# Teknisk motivering: integrationstester

## Beslut

Integrationstesterna ska stoppa ändringar där API:et inte fungerar korrekt tillsammans med databaserna. Jag tycker att kontrollen ska få stoppa en ändring även om övriga CI-kontroller är godkända.

## Vad den stoppar och vad den släpper igenom

Kontrollen `Run integration tests` i `.github/workflows/ci.yml` kör `npm run test:api`. Den startar PostgreSQL och MongoDB, och fyller databasen med test data och migrerar loggar innan testerna körs.

Ett verkligt exempel är testet `createTour med token skapar turen i den inloggades namn` i `api/src/graphql/server.test.js`. där röd CI-körning misslyckades detta test eftersom det förväntade sig `undefined`, men fick ett objekt.

Röd körning: https://github.com/i-nywall/utpost/actions/runs/48115223295

Kontrollen testar inte hela användarupplevelsen.

## Alternativet vi valde bort

Ett alternativ hade varit att bara köra integrationstesterna manuellt eller lokalt och före en merge. Vi valde inte det eftersom det är lättare att glömma och eftersom olika utvecklare kan ha olika lokala miljöer. CI är en automatiserad kontroll för varje ändring och det är lätt att ha kontroll.

## Priset

Kontrollen kostar extra väntetid och CI-resurser eftersom två databastjänster måste startas och förberedas. Om ett test misslyckas behöver utvecklarna också lägga tid på felsökning.

## Vad som hade fått mig att byta

Om integrationstesterna ofta gav falska fel eller tog orimligt lång tid skulle jag överväga att optimera dem eller flytta vissa tester till ett separat jobb. Jag skulle bara ta bort kontrollen om samma viktiga integrationsrisk kunde täckas på ett annat tillförlitligt sätt.

## Dokumentationen jag läste

Sidan: https://docs.github.com/en/actions/tutorials/use-containerized-services

Läst: 2026-12-11

Det som avgjorde: Dokumentationen visar hur databaser kan köras som service containers i GitHub Actions och göras tillgängliga för jobbets tester. Det stödjer vårt val att använda PostgreSQL och MongoDB som tjänster i integration-jobbet.

Det den inte svarade på: Dokumentationen avgör inte hur många integrationstester som behövs eller vilka specifika delar av Utpost som bör testas.

## Underskrift

Adrian, 2026-12-11

Jag har skrivit det här själv och kan försvara det muntligt.


