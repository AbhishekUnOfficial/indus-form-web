const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A record id from a URL. Checking it before the query keeps a malformed id
 * from reaching PostgREST, where it would come back as a 400 and be reported
 * as a connection problem instead of a missing page.
 */
export function isRecordId(value: string): boolean {
  return UUID.test(value);
}
