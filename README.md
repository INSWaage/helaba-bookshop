# Bücherkatalog für die SAP-BTP-Schulung

Ein kleines Beispiel mit CAP Node.js, CDS, OData V4 und Freestyle SAPUI5, angelehnt an [capire/bookshop](https://github.com/capire/bookshop). Im Browser blättern die Teilnehmenden durch den Katalog. Cloud Integration legt über einen separaten OData-Service ein Buch an, das nach dem Aktualisieren in derselben Liste erscheint.

## Lokal starten

Node.js 24 verwenden. Im Projektverzeichnis ausführen:

```sh
npm ci
npm test
npm run watch
```

Den [SAPUI5-Katalog](http://localhost:4004/index.html) im Browser öffnen. Der lesende Katalog ist lokal ohne Anmeldung verfügbar. Für den technischen Import gilt das lokale Testkonto `integration / integration`. In Cloud Foundry erfordert auch der Katalog ein gültiges XSUAA-Token.

| Einstieg | Zweck |
| --- | --- |
| `db/schema.cds` und `db/data/` | Modell und Beispieldaten |
| `srv/catalog.cds` | Lesender Katalog für SAPUI5 |
| `srv/integration.cds` | Technische Buchanlage |
| `app/bookshop/` | XML-View und Datenbindung an OData V4 |
| `mta.yaml` | CAP, App Router und XSUAA für Cloud Foundry |

SQLite läuft im Arbeitsspeicher. Bei jedem CAP-Start wird das Schema aus CDS erzeugt und mit sechs Büchern aus CSV befüllt. Importierte Bücher bleiben bis zum nächsten Prozessneustart verfügbar. Eine Instanz genügt für die Demo. [CAP-Dokumentation zu SQLite](https://cap.cloud.sap/docs/guides/databases/sqlite)

## MTA auf SAP BTP bereitstellen

Vorausgesetzt sind ein Cloud-Foundry-Space mit Deployment-Berechtigung, Node.js-Buildpack mit Node 24, 512 MB App-Quota sowie das XSUAA-Entitlement für den Plan `application`. Auf dem Rechner sind Node.js 24, MBT, GNU Make und die CF CLI mit dem MultiApps-Plug-in erforderlich.

```sh
cf login --sso
cf target -o '<ORG>' -s '<SPACE>'
mbt build
cf deploy mta_archives/helaba-bookshop_1.0.0.mtar
cf apps
```

Die Route mit dem Suffix `-ui` öffnet den Katalog. Der App Router leitet zum BTP-Login weiter und gibt das Token für Katalogabfragen an CAP weiter. Die Route mit dem Suffix `-api` ist der technische Einstieg für Cloud Integration. Falls die Routen bereits vergeben sind, vor dem Build `route-prefix` in `mta.yaml` auf einen im Zielsystem eindeutigen Wert ändern. Der Präfix steuert beide Routen und die XSUAA-App-ID.

Bei Bedarf helfen `cf logs helaba-bookshop-cap --recent` und `cf logs helaba-bookshop-router --recent`. `cf undeploy helaba-bookshop --delete-services --delete-service-keys` entfernt später auch die Demo-Serviceinstanz und ihre Schlüssel.

## Ein Buch aus Cloud Integration anlegen

`POST /odata/v4/integration/Books` mit `Content-Type: application/json` und `Prefer: return=minimal`. CAP vergibt die Buch-ID und liefert bei Erfolg HTTP 204 mit der ID im `Location`-Header. Die Autor-ID muss auf einen bestehenden Eintrag verweisen. Titel, Autor, Preis und Bestand sind Pflichtfelder. Preis (EUR) und Bestand müssen mindestens null sein. Ein weiterer POST erzeugt ein weiteres Buch.

```json
{
  "title": "Ein Buch aus Cloud Integration",
  "author_ID": "a0000000-0000-4000-8000-000000000001",
  "price": 18.90,
  "stock": 5
}
```

Den Aufruf unabhängig von BTP lokal ausprobieren:

```sh
curl -i -u integration:integration \
  -H 'Content-Type: application/json' \
  -H 'Prefer: return=minimal' \
  --data '{"title":"Ein Buch aus Cloud Integration","author_ID":"a0000000-0000-4000-8000-000000000001","price":18.90,"stock":5}' \
  http://localhost:4004/odata/v4/integration/Books
```

1. Einen Schlüssel der Demo-XSUAA-Instanz anlegen, etwa mit `cf create-service-key helaba-bookshop-auth bookshop-integration '{"credential-type":"binding-secret"}'`. Die Werte für `url`, `clientid` und `clientsecret` per `cf service-key helaba-bookshop-auth bookshop-integration` abrufen und direkt in das Security Material übernehmen. Den Schlüssel wie ein Passwort behandeln.
2. In Cloud Integration unter **Security Material** ein Artefakt vom Typ **OAuth2 Client Credentials** anlegen. Als Token Service URL `<url>/oauth/token` aus dem Schlüssel hinterlegen, Client-ID und Secret übernehmen und das Artefakt als `BOOKSHOP_CAP` deployen.
3. Im iFlow den **HTTP Receiver Adapter** auf `https://<API-Route>/odata/v4/integration/Books` konfigurieren. Als Methode `POST`, Proxy Type `Internet`, Authentifizierung `OAuth2 Client Credentials` und Credential Name `BOOKSHOP_CAP` wählen. Den JSON-Body und die Header `Content-Type: application/json` und `Prefer: return=minimal` beispielsweise per Content Modifier setzen.
4. Den iFlow auslösen, HTTP 204 und die erzeugte ID im `Location`-Header prüfen. Im SAPUI5-Katalog auf **Aktualisieren** klicken oder nach dem neuen Titel suchen.

CAP verlangt für den Import die Pseudorolle `internal-user`. Sie verlangt ein technisches Token aus derselben XSUAA-Instanz. Ein regulärer Browser-Login reicht dafür nicht. Die Rolle gilt für technische Clients dieser Demo-Instanz, daher den Service Key nur für den vorgesehenen iFlow bereitstellen. [CAP-Pseudorollen](https://cap.cloud.sap/docs/guides/security/cap-users) · [SAP HTTP Receiver Adapter](https://help.sap.com/docs/integration-suite/sap-integration-suite/http-receiver-adapter)

## Zehn Minuten Schulung

1. **2 Min.** Lokal starten. Am CDS-Modell die Beziehung Buch → Autor zeigen und in den CSV-Dateien die Startdaten finden.
2. **2 Min.** Katalogservice, OData-Metadaten unter `/odata/v4/catalog/$metadata` und die Bindung der Tabelle an `/Books` zeigen. Einen Titel suchen.
3. **1 Min.** Als kleine CDS-Änderung `isbn : String(13);` im Modell ergänzen, `isbn` in die Katalogprojektion aufnehmen und die neuen OData-Metadaten zeigen. Die passende Tabellenspalte und CSV-Werte eignen sich als kurze Übung.
4. **3 Min.** Die zwei MTA-Module und XSUAA zeigen, Build und Deploy auslösen und die UI über den BTP-Login öffnen. Bei längerer Wartezeit eine vorab bereitgestellte Version verwenden.
5. **2 Min.** Einen vorbereiteten iFlow auslösen. HTTP 204 und die Buch-ID zeigen, die Liste aktualisieren und das Buch suchen. Erwähnen, dass die Demo nach einem CAP-Neustart wieder mit den CSV-Daten startet.
