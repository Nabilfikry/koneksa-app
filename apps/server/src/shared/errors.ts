/** Dilempar state machine domain; kernel tRPC memetakannya ke 409 CONFLICT. */
export class TransitionError extends Error {
  constructor(
    readonly from: string,
    readonly to: string
  ) {
    super(`Perpindahan status dari "${from}" ke "${to}" tidak diizinkan.`);
    this.name = "TransitionError";
  }
}
