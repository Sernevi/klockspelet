export const MINECRAFT_FACTS = [
  'I Minecraft kan du bygga med många olika sorters block.',
  'Trä från träd kan användas för att göra plankor och pinnar.',
  'En arbetsbänk låter dig tillverka fler saker än du kan göra direkt i din packning.',
  'Facklor kan tillverkas av pinnar och kol eller träkol.',
  'Med en ugn kan du smälta malm och laga mat.',
  'Du kan odla vete genom att plantera frön på bearbetad jord.',
  'En båt kan användas för att färdas över vatten.',
  'I kreativt läge kan du flyga och bygga utan att samla alla block först.',
  'I överlevnadsläget behöver du hålla koll på hälsan och hungern.',
  'Kompassens nål pekar normalt mot världens startpunkt, inte mot norr.',
  'Med en karta kan du se delar av världen som du har utforskat.',
  'I Minecraft finns både dag och natt, och natten kan hoppas över med en säng.',
  'Du kan använda en hink för att flytta vatten eller lava.',
  'Rödsten kan användas för att bygga kretsar, dörrar och andra uppfinningar.',
  'En sköld kan hjälpa dig att skydda dig mot attacker.',
  'Du kan hitta olika naturtyper, som öknar, skogar och snöiga områden.',
];

export function createMinecraftFacts(rng = Math.random) {
  let previous = -1;
  return () => {
    let index = Math.floor(rng() * (MINECRAFT_FACTS.length - (previous === -1 ? 0 : 1)));
    if (index >= previous && previous !== -1) index += 1;
    previous = index;
    return MINECRAFT_FACTS[index];
  };
}
