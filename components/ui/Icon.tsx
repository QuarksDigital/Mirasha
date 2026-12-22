const PATHS = {
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  target: "M12 3v3m0 12v3M3 12h3m12 0h3M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4",
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8Z",
  user: "M12 12a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6ZM4.5 20.5c.8-3.7 3.8-6 7.5-6s6.700 2.300 7.500 6",
  cart: "M5 8h14l-1.200 11.100a2 2 0 0 1-2 1.900H8.200a2 2 0 0 1-2-1.900L5 8Zm4 2V6.500a3 3 0 0 1 6 0V10",
  bag: "M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8Zm5 0V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M4 13h16",
  flame: "M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4.500.500 1.500 1.200 2 2 2.200C10.500 8 11 5.500 12 3Z",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4.500c0 3 1.300 4.500 3.700 4.700M16 6h3.500c0 3-1.300 4.500-3.700 4.700M12 13v4m-4 3h8m-6-3h4v3h-4v-3Z",
  gift: "M4 9h16v4H4V9Zm1 4h14v7H5v-7Zm7-4v11M12 9S10.500 4 8 4.500 7.500 9 12 9Zm0 0s1.500-5 4-4.500S16.500 9 12 9Z",
  truck: "M3 6h11v10H3V6Zm11 4h4l3 3v3h-7v-6ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2",
  tag: "M4 4h8l8 8-8 8-8-8V4Zm4.500 5a.500.500 0 1 0 0-1 .500.500 0 0 0 0 1Z",
  heart: "M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20Z",
  box: "M4 8l8-4 8 4v8l-8 4-8-4V8Zm0 0 8 4 8-4m-8 4v8",
  back: "M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10",
  star: "m12 4 2.500 5.200 5.700.800-4.100 4 1 5.600L12 17l-5.100 2.600 1-5.600-4.100-4 5.700-.800L12 4Z",
  shield: "M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6l-7-3Zm-3 9 2 2 4-4",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.500-11.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700m0 3h.010",
  trash: "M5 7h14M9 7V4h6v3m-8 0 1 13h8l1-13",
  book: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h10",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, className = "h-5 w-5", solid = false }: { name: IconName; className?: string; solid?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.700" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
