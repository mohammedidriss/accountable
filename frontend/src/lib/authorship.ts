/** A teammate, with the name already falling back to their email (U8). */
export type Person = { id: string; name: string };

/** Who added a record and who last changed it, and when. Nobody is recorded on records from before sign-in (U12). */
export type Authorship = {
  created_at: string;
  created_by: Person | null;
  updated_at: string;
  updated_by: Person | null;
};
