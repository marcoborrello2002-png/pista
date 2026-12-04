# Pista

App di allenamento personale, pensata per chi parte da zero: corsa (programma Couch to 5K), corpo libero senza attrezzi, respirazione e stretching. Funziona su iPhone come webapp: si apre in Safari e si aggiunge alla schermata Home. Lavora anche offline.

**Apri l'app:** https://marcoborrello2002-png.github.io/pista/

## Cosa fa
- **Seduta consigliata del giorno** (A gambe e glutei, B parte alta, C tutto il corpo), sempre con la corsa. Si può cambiare con "Cambia": A, B, C, solo corsa, solo circuito.
- **Si adatta**: a fine seduta dici se un esercizio o la corsa è stata facile, giusta o troppo dura. Gli esercizi salgono o scendono di livello; la corsa troppo dura si ripete, due volte facile si va avanti più in fretta.
- **Libreria** di allenamenti mirati da 10, 15 o 20 minuti: addome, gambe e glutei, parte alta, schiena e postura, mobilità, cardio, scarico.
- **Respirazione** guidata (diaframmatica, coerenza cardiaca, quadrata, sospiro fisiologico, 4-7-8) e **stretching**.
- **Minuti aerobici** della settimana verso l'obiettivo di 150.
- **Come ti senti oggi?** Stanco, normale o carico: il circuito si accorcia o si allunga.
- **Ogni giorno** 10 minuti di **cervicale** (collo profondo, scapole, dorso) o di **elasticità** (2 × 30 secondi per lato sui muscoli principali).
- **La tua forma**: indice da 0 a 100 e test di forma compilati in automatico da quello che fai.
- **Peso** settimanale con tendenza e traguardo del 5%.
- **Passi** dall'app Salute tramite un Comando Rapido (guida dentro l'app).
- **Riepilogo** della settimana appena finita.
- **Figurine animate** per ogni esercizio, allungamento e per la corsa: mostrano il movimento durante la seduta e, nel recupero, l'esercizio che arriva.
- Avvisi vocali in italiano, pensati per stare sopra la musica.

I dati restano solo sul telefono (memoria del browser). Fai ogni tanto **Backup dati → Scarica file**.

Consigli generali, non sostituiscono il parere del medico.

## Sviluppo
- `npm test` — test della logica (Node 18+)
- `npm run build` — genera il sito in `docs/` (servito da GitHub Pages)
- `python3 tools/check.py` — prova completa nel browser con Playwright

Il codice sta in `app/src` (`logic.js` logica pura, `data.js` contenuti, `anim.js` motore delle figurine, `anim-data.js` pose degli esercizi, `app.js` interfaccia, `index.html` pagina). `python3 tools/sheet.py` disegna tutte le figurine su fogli di controllo. 
