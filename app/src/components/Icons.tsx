/* Simple line icons, 24px grid. */
const paths: Record<string, string> = {
  tune:"M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zM13 14h4v6h-4z",
  goal:"M20 10a8.5 8.5 0 1 1-6-6M16 11a4.5 4.5 0 1 1-3-3M11 13 21 3m-4 0v4h4",
  moon:"M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z",
  sun:"M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  panel:"M4 4h16v16H4zM10 4v16",
  today: "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z",
  calendar: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10h16M8 4v4M16 4v4",
  habits: "M12 20v-7m0 0c0-4 3-6 6-6 0 4-3 6-6 6zm0 0c0-3-2-5-5-5 0 3 2 5 5 5zM8 20h8",
  journal: "M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h10M10 8h5",
  forest: "M12 2L5 12H8L3 18H21L16 12H19ZM12 18V22",
  money: "M4 7h16v11H4zM4 11h16M15 15h2",
  shelf: "M5 4h3v16H5zM10 6h3v14h-3zM15.5 5.5l2.8-.8 3.2 14.6-2.8.7zM3 20h18",
  board: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 1 0 0-.01",
  notes: "M6 4h9l3 3v13H6zM9 10h6M9 14h6M9 18h3",
  balance: "M12 2a10 10 0 1 0 10 10M12 6a6 6 0 1 0 6 6M12 10a2 2 0 1 0 2 2",
  reset: "M5 12a7 7 0 1 0 2-5M5 4v4h4",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  plus: "M12 5v14M5 12h14",
};

export function Icon({ name, size = 20 }: { name: keyof typeof paths | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}
