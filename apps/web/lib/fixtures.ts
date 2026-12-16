export const stages = {
  new: "Baru",
  contacted: "Dihubungi",
  in_discussion: "Diskusi",
  won: "Berhasil",
  lost: "Ditutup",
} as const;

export type Stage = keyof typeof stages;

type Interaction = {
  channel: string;
  date: string;
  note: string;
};

type FollowUp = {
  title: string;
  bucket: "overdue" | "today" | "upcoming";
  time: string;
};

type Lead = {
  id: string;
  name: string;
  initials: string;
  color: string;
  stage: Stage;
  source: string;
  history: Interaction[];
  followUp?: FollowUp;
};

export const leads: Lead[] = [
  {
    id: "nadia-aruna", name: "Nadia Aruna", initials: "NA", color: "lilac",
    stage: "in_discussion", source: "Referensi",
    followUp: { title: "Konfirmasi agenda percakapan", bucket: "overdue", time: "Kemarin, 14.00" },
    history: [
      { channel: "Telepon", date: "2 hari lalu", note: "Nadia meminta konfirmasi agenda untuk percakapan berikutnya." },
      { channel: "Catatan", date: "4 hari lalu", note: "Jadwal percakapan akan dikonfirmasi bersama." },
    ],
  },
  {
    id: "bima-pradana", name: "Bima Pradana", initials: "BP", color: "mint",
    stage: "contacted", source: "Kenalan",
    followUp: { title: "Cek waktu yang cocok untuk telepon", bucket: "today", time: "Hari ini, 14.00" },
    history: [{ channel: "WhatsApp · dicatat manual", date: "3 hari lalu", note: "Bima akan mengabari waktu yang cocok untuk menelepon." }],
  },
  {
    id: "dewi-kirana", name: "Dewi Kirana", initials: "DK", color: "peach",
    stage: "new", source: "Referensi",
    followUp: { title: "Hubungi prospek untuk perkenalan", bucket: "upcoming", time: "Besok, 10.00" },
    history: [],
  },
  {
    id: "raka-wibawa", name: "Raka Wibawa", initials: "RW", color: "blue",
    stage: "won", source: "Kenalan",
    history: [{ channel: "Catatan", date: "3 hari lalu", note: "Hasil percakapan terakhir sudah dicatat." }],
  },
  {
    id: "sinta-laras", name: "Sinta Laras", initials: "SL", color: "rose",
    stage: "lost", source: "Acara",
    history: [{ channel: "Catatan", date: "Kemarin", note: "Prospek meminta untuk menutup percakapan." }],
  },
  {
    id: "niko-pamungkas", name: "Niko Pamungkas", initials: "NP", color: "blue",
    stage: "new", source: "Acara", history: [],
  },
  {
    id: "leni-savitri", name: "Leni Savitri", initials: "LS", color: "peach",
    stage: "contacted", source: "Referensi", history: [],
  },
  {
    id: "arka-ramadhan", name: "Arka Ramadhan", initials: "AR", color: "mint",
    stage: "in_discussion", source: "Kenalan", history: [],
  },
];

export const followUpStatus = {
  overdue: { label: "Terlambat", tone: "rose" },
  today: { label: "Hari ini", tone: "lilac" },
  upcoming: { label: "Mendatang", tone: "slate" },
} as const;

export const stageTone: Record<Stage, string> = {
  new: "blue",
  contacted: "lilac",
  in_discussion: "peach",
  won: "mint",
  lost: "slate",
};
