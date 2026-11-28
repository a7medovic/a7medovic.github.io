# Ultrasound Signs (علامات السونار)

Flashcards, quiz and clinical cases for classic ultrasound signs. Installable PWA that works offline.

## Add a sign
1. Put three images in `img/cards/`: `<id>-front.webp`, `<id>-back.webp` (636x853), `<id>-us.webp` (ultrasound only).
2. Put a square thumbnail in `img/icons/<id>.webp` (160x160).
3. Add an entry to `data/cards.json` (`id`, `name`, `short`, `means`, `cat`, optional `group` for look-alike signs).
4. Optional: add a case to `data/cases.json` (the first option is always the correct one).
5. Regenerate `sw.js` so the offline cache picks up the new files (its `VERSION` and `ASSETS` list).
