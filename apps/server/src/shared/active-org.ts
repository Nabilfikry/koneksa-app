import type { OrgType } from "./domain.js";

/**
 * Organisasi pemanggil yang dibawa konteks tRPC. Sengaja sempit: kernel tRPC dan modul lain
 * tidak bergantung pada bentuk tabel `organizations` milik modul organization.
 */
export interface ActiveOrg {
  id: string;
  type: OrgType;
  name: string;
  slug: string;
  status: "draft" | "published";
}
