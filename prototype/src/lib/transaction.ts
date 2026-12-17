import type { Payload, PayloadRequest } from "payload";

/**
 * Startet eine DB-Transaktion und liefert das `req`-Fragment für die Local API.
 *
 * **Wichtig (Payload v3):** Die Local API erkennt eine bestehende Transaktion am Feld
 * `req.transactionID`. `req.transaction` ist deprecated und wird ignoriert — reicht man
 * es durch, ruft Payload intern `initTransaction()` auf, startet eine **zweite**
 * Transaktion und läuft bei SQLite sofort in `SQLITE_BUSY` (genau das ist im Prototyp
 * passiert). Bei Postgres wäre es ein stiller zweiter, unabhängiger Transaktionsrahmen.
 *
 * Bounded Retry: SQLite erlaubt nur einen Schreiber. Der Adapter setzt `busy_timeout`
 * nur auf der Verbindung, die beim Connect existierte — die Transaktionsverbindung
 * bekommt keine Wartezeit. Kurzlebige Kollisionen (z. B. parallele Schema-PRAGMAs)
 * werden deshalb hier mit Backoff abgefangen.
 */
export async function beginTransaction(
  payload: Payload,
): Promise<{ transactionID: string | number } & Partial<PayloadRequest> | null> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const transactionID = await payload.db.beginTransaction();
      if (!transactionID) return null;
      return { transactionID };
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 100 * attempt));
    }
  }
  return null;
}
