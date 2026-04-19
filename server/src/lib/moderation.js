const BAD_WORDS = [
  'mierda','puta','coño','joder','hostia','gilipollas','cabrón','imbécil',
  'idiota','estúpido','fuck','shit','bitch','asshole','damn','crap','idiot',
  'moron','loser','hate','kill','stupid','dumb',
];

export function containsProfanity(text) {
  const lower = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return BAD_WORDS.some((w) => lower.includes(w));
}

export function sanitize(text) {
  return text.trim().replace(/<[^>]*>/g, '').slice(0, 5000);
}
