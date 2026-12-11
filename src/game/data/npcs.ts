/** Karakter dekoratif Rumah Wak We (Stage 06 Bagian E). MURNI dekorasi: tidak memengaruhi aturan atau balance. */
export type NpcId = 'wakwe' | 'nia' | 'belang';
export type NpcMood = 'calm' | 'happy' | 'scared' | 'sad';

export interface NpcDef {
  id: NpcId;
  name: string;
  role: string;
  /** Sifat singkat (untuk ensiklopedia). */
  trait: string;
  palette: { skin: string; main: string; accent: string; hair: string };
}

export const NPCS: readonly NpcDef[] = [
  { id: 'wakwe', name: 'Wak We', role: 'Pemilik rumah', trait: 'Sabar, bijak, dan keras kepala soal kebunnya; selalu bilang "tenang, belum kiamat".',
    palette: { skin: '#e0a672', main: '#3f7fb5', accent: '#f2e6c8', hair: '#f4f4f0' } },
  { id: 'nia', name: 'Nia', role: 'Cucu Wak We', trait: 'Ceria dan pemberani; paling cepat melihat zombie dari jendela dan suka berteriak "Awas, Wak!".',
    palette: { skin: '#f0b98a', main: '#e8567a', accent: '#ffd24a', hair: '#2b1c14' } },
  { id: 'belang', name: 'Belang', role: 'Kucing peliharaan', trait: 'Pemalas tapi peka; ekornya berdiri tegak kalau ada zombie mendekat.',
    palette: { skin: '#f4efe6', main: '#f4efe6', accent: '#d9822b', hair: '#d9822b' } }
];
export const NPC_BY_ID: ReadonlyMap<NpcId, NpcDef> = new Map(NPCS.map((n) => [n.id, n]));

/** Ekspresi per kejadian. */
export const NPC_MOODS: readonly NpcMood[] = ['calm', 'happy', 'scared', 'sad'];

/** Kalimat briefing per lingkungan (id lingkungan → ucapan Wak We). Teks harus sesuai efek yang benar-benar berlaku. */
export const WAKWE_BRIEFING: Readonly<Record<string, string>> = {
  halaman: 'Siang cerah, Sun melimpah. Tanam dulu SuryaSprout, baru yang lain.',
  belakang: 'Sore begini Sun agak telat jatuhnya. Sabar, jangan buru-buru.',
  tanahbasah: 'Hati-hati, tanahnya licin! Zombie di genangan jalannya lebih lambat — manfaatkan.',
  malam: 'Malam hari Sun langit jarang turun. Tanam banyak SuryaSprout; jamur justru lebih murah dan galak.',
  kabut: 'Kabut tebal, tanaman cuma melihat dekat. SuryaSprout dan Luti\'o menerangi sekitarnya.',
  hujan: 'Hujan deras: api BaraBiji dan ledakan Nangka melemah, tapi petir PetirPandan makin garang.',
  bos: 'Ini arena Bos Kampung. Tidak ada Sun dari langit — andalkan SuryaSprout, Nak!'
};
export const NPC_LINES = {
  win: { wakwe: 'Kebunku selamat! Siapa bilang aku khawatir?', nia: 'Hore! Kita menang, Wak!', belang: 'Meong! (mendengkur)' },
  lose: { wakwe: 'Aduh… tenang, kita coba lagi.', nia: 'Wak, mereka masuk rumah!', belang: 'Meong… (bersembunyi)' }
} as const;
