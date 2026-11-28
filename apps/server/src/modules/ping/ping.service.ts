import { Injectable } from "@nestjs/common";
import { assertOwnership } from "../../auth/roles.js";

export interface PingNote {
  id: string;
  ownerId: string;
  title: string;
}

@Injectable()
export class PingService {
  private readonly sampleNotes: PingNote[] = [
    { id: "note-1", ownerId: "seed-owner-1", title: "Contoh Catatan Milik Owner 1" },
  ];

  hello(name: string) {
    return {
      message: `Halo ${name}, KONEKSA NestJS + tRPC aktif`,
      timestamp: new Date().toISOString(),
    };
  }

  echo(text: string) {
    return {
      received: text,
      length: text.length,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Demonstrates ownership check pattern inside a NestJS domain service.
   */
  getOwnedNote(noteId: string, actorId: string, actorRole: string): PingNote {
    const note = this.sampleNotes.find((item) => item.id === noteId);
    if (!note) {
      assertOwnership("__missing__", actorId, actorRole);
    }
    assertOwnership(note!.ownerId, actorId, actorRole);
    return note!;
  }
}
