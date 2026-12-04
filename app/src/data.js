// Contenuti: scale di progressione, stretching, respirazione.
(function (root) {
  const moves = {
    gambe: [
      { name: 'Alzati e siediti', target: '10', reps: 10, cue: 'Da seduto su panchina o sedia, alzati senza aiutarti con le mani e torna giù piano. Piedi larghi come le anche.' },
      { name: 'Mezzo squat', target: '10', reps: 10, cue: 'Scendi a metà spingendo il sedere indietro, come per sederti. Talloni a terra, petto alto.' },
      { name: 'Squat completo', target: '12', reps: 12, cue: 'Scendi finché le cosce sono parallele al suolo, ginocchia nella direzione delle punte. Risali spingendo dai talloni.' },
      { name: 'Affondi indietro', target: '8 per gamba', reps: 8, cue: 'Fai un passo lungo indietro e scendi col ginocchio vicino a terra. Il busto resta dritto. Alterna le gambe.' },
      { name: 'Squat con pausa', target: '10', reps: 10, cue: 'Squat completo con 3 secondi fermo in basso. Niente rimbalzo: risali con controllo.' },
      { name: 'Squat bulgaro', target: '8 per gamba', reps: 8, cue: 'Piede dietro appoggiato su una panchina, scendi sulla gamba davanti. Ginocchio sopra il piede.', needsEquip: true,
        alt: { name: 'Affondi camminati lenti', cue: 'Affondi in avanti camminando, 2 secondi in basso a ogni passo. Busto dritto.' } },
      { name: 'Squat con salto', target: '10', reps: 10, cue: 'Squat e poi salta in alto. Atterra morbido sugli avampiedi e scendi subito nel prossimo squat.' },
      { name: 'Pistol assistito', target: '5 per gamba', reps: 5, cue: 'Su una gamba sola, l\'altra tesa avanti. Tieniti a un palo o un albero con una mano e scendi più che puoi.', needsEquip: true,
        alt: { name: 'Squat su una gamba alla panchina immaginaria', cue: 'Su una gamba, scendi indietro finché riesci a controllare (anche poco) e risali. Braccia avanti per l\'equilibrio.' } },
    ],
    spinta: [
      { name: 'Piegamenti al muro', target: '12', reps: 12, cue: 'Mani al muro all\'altezza delle spalle, corpo dritto come una tavola. Porta il petto al muro e spingi via.' },
      { name: 'Piegamenti rialzati alti', target: '10', reps: 10, cue: 'Mani su un appoggio all\'altezza della vita (schienale panchina, muretto, tavolo). Corpo dritto, gomiti a 45°.' },
      { name: 'Piegamenti rialzati bassi', target: '10', reps: 10, cue: 'Mani su un gradino o sulla seduta della panchina. Petto vicino all\'appoggio, addominali stretti.' },
      { name: 'Piegamenti a terra', target: '8', reps: 8, cue: 'Mani sotto le spalle, corpo dritto dalla testa ai talloni. Scendi finché il petto quasi tocca terra.' },
      { name: 'Piegamenti lenti', target: '8', reps: 8, cue: '3 secondi per scendere, 1 per salire. Se il bacino cede, fermati.' },
      { name: 'Piegamenti stretti', target: '8', reps: 8, cue: 'Mani vicine sotto il petto, gomiti lungo i fianchi. Lavorano di più i tricipiti.' },
      { name: 'Piegamenti piedi rialzati', target: '8', reps: 8, cue: 'Piedi su un gradino o panchina, mani a terra. Corpo dritto, scendi fino quasi a terra.' },
      { name: 'Piegamenti arciere', target: '5 per lato', reps: 5, cue: 'Mani molto larghe: scendi verso una mano mentre l\'altro braccio resta quasi teso. Alterna i lati.' },
    ],
    glutei: [
      { name: 'Ponte glutei', target: '12', reps: 12, cue: 'Sdraiato, ginocchia piegate. Spingi dai talloni e alza il bacino finché il corpo fa una linea dalle spalle alle ginocchia.' },
      { name: 'Ponte con pausa', target: '12', reps: 12, cue: 'Come il ponte, ma 2 secondi fermo in alto stringendo i glutei.' },
      { name: 'Ponte su una gamba', target: '8 per gamba', reps: 8, cue: 'Una gamba tesa in alto, spingi solo col tallone dell\'altra. Il bacino resta dritto.' },
      { name: 'Hip thrust', target: '12', reps: 12, cue: 'Schiena appoggiata al bordo di una panchina, piedi a terra. Alza il bacino fino a busto orizzontale.', needsEquip: true,
        alt: { name: 'Ponte con piedi lontani e pausa', cue: 'Ponte con i piedi un po\' più lontani dal sedere, 3 secondi fermo in alto.' } },
      { name: 'Stacco su una gamba', target: '8 per gamba', reps: 8, cue: 'In piedi su una gamba, piegati in avanti con la schiena dritta mentre l\'altra gamba va indietro. Risali stringendo il gluteo.' },
      { name: 'Hip thrust su una gamba', target: '8 per gamba', reps: 8, cue: 'Schiena sulla panchina, una sola gamba a terra. Spingi fino a busto orizzontale.', needsEquip: true,
        alt: { name: 'Ponte su una gamba con pausa', cue: 'Ponte su una gamba con 3 secondi fermo in alto. Bacino sempre dritto.' } },
    ],
    core: [
      { name: 'Dead bug', target: '8 per lato', reps: 8, cue: 'Sdraiato, braccia in alto e ginocchia a 90°. Allunga braccio e gamba opposti tenendo la schiena bassa incollata a terra.' },
      { name: 'Plank sugli avambracci', target: '20"', secs: 20, cue: 'Gomiti sotto le spalle, corpo dritto. Stringi glutei e pancia, respira normalmente.' },
      { name: 'Plank', target: '40"', secs: 40, cue: 'Come prima, ma 40 secondi. Se la schiena si inarca, appoggia le ginocchia per gli ultimi secondi.' },
      { name: 'Plank laterale', target: '25" per lato', secs: 50, cue: 'Su un avambraccio, corpo dritto di fianco, bacino alto. A metà tempo cambia lato.' },
      { name: 'Hollow raccolto', target: '20"', secs: 20, cue: 'Sdraiato, schiena bassa a terra, spalle e piedi sollevati con ginocchia al petto. Tieni la posizione.' },
      { name: 'Plank con tocco spalla', target: '10 per lato', reps: 10, cue: 'In plank a braccia tese, tocca la spalla opposta con una mano alla volta senza far ruotare il bacino.' },
      { name: 'Hollow hold', target: '30"', secs: 30, cue: 'Schiena bassa incollata a terra, braccia sopra la testa e gambe tese sollevate. Corpo a banana.' },
      { name: 'Hollow rock', target: '15', reps: 15, cue: 'Dalla posizione hollow dondola avanti e indietro senza perdere la forma.' },
    ],
    schiena: [
      { name: 'Superman', target: '10', reps: 10, cue: 'A pancia in giù, alza insieme braccia, petto e gambe di qualche centimetro. 1 secondo su, poi giù piano.' },
      { name: 'Y-T-W a terra', target: '6 giri', reps: 6, cue: 'A pancia in giù, braccia a Y, poi a T, poi a W, sollevandole ogni volta e stringendo le scapole. Un giro = le tre lettere.' },
      { name: 'Angeli della neve rovesciati', target: '10', reps: 10, cue: 'A pancia in giù, braccia sollevate: portale dai fianchi sopra la testa ad arco senza toccare terra.' },
      { name: 'Superman con pausa', target: '10', reps: 10, cue: 'Superman con 3 secondi fermo in alto, scapole strette.' },
      { name: 'Rematore alla sbarra bassa', target: '8', reps: 8, cue: 'Sotto una sbarra all\'altezza della vita, ginocchia piegate. Tira il petto alla sbarra stringendo le scapole.', needsEquip: true,
        alt: { name: 'Superman a nuoto', cue: 'A pancia in giù, braccia e gambe sollevate: muovi le braccia come a rana per 1 ripetizione. Lento.' } },
      { name: 'Rematore a gambe tese', target: '8', reps: 8, cue: 'Come prima ma gambe tese e corpo dritto. Più sei orizzontale, più è duro.', needsEquip: true,
        alt: { name: 'Y-T-W lento con pausa', cue: 'Y-T-W con 3 secondi fermo in ogni posizione.' } },
      { name: 'Trazioni negative', target: '5', reps: 5, cue: 'Sali con un salto sopra la sbarra e scendi lentamente in 5 secondi fino a braccia tese.', needsEquip: true,
        alt: { name: 'Superman lungo', cue: 'Tieni la posizione superman alta 10 secondi a ripetizione, respirando.' } },
    ],
  };

  const stretchPost = [
    { name: 'Polpaccio destro al muro', secs: 30, cue: 'Mani al muro, gamba dietro tesa e tallone a terra. Spingi il bacino verso il muro.' },
    { name: 'Polpaccio sinistro al muro', secs: 30, cue: 'Cambia gamba: tallone a terra, gamba dietro tesa.' },
    { name: 'Quadricipite destro', secs: 30, cue: 'In piedi, prendi il piede destro e portalo al sedere. Ginocchia vicine, appoggiati se serve.' },
    { name: 'Quadricipite sinistro', secs: 30, cue: 'Cambia lato: piede sinistro al sedere, bacino in avanti.' },
    { name: 'Femorali', secs: 40, cue: 'Gambe tese, piegati in avanti dalle anche con la schiena lunga. Senza molleggiare.' },
    { name: 'Flessore anca destro', secs: 30, cue: 'Affondo basso col ginocchio destro a terra, spingi il bacino avanti.' },
    { name: 'Flessore anca sinistro', secs: 30, cue: 'Cambia lato: ginocchio sinistro a terra, bacino avanti.' },
    { name: 'Collo: orecchio verso la spalla', secs: 40, cue: 'Seduto o in piedi, spalle basse, porta piano l\'orecchio verso la spalla. A metà cambia lato.' },
    { name: 'Petto al palo o al muro', secs: 30, cue: 'Avambraccio appoggiato a un palo o muro, ruota piano il busto dall\'altra parte. Poi cambia lato a metà.' },
  ];

  const stretchSessions = [
    { id: 'dopo', title: 'Dopo la corsa', mins: 4, items: stretchPost },
    { id: 'total', title: 'Total body', mins: 10, items: [
      { name: 'Rotazioni del collo', secs: 40, cue: 'Lente, metà da un lato e metà dall\'altro. Spalle basse.' },
      { name: 'Apertura spalle', secs: 40, cue: 'Intreccia le mani dietro la schiena e allunga le braccia aprendo il petto.' },
      { name: 'Allungamento laterale', secs: 40, cue: 'Braccio sopra la testa, piegati di lato. A metà tempo cambia lato.' },
      { name: 'Gatto-mucca', secs: 60, cue: 'A quattro zampe: inspira inarcando la schiena, espira arrotondandola. Lento, seguendo il respiro.' },
      { name: 'Posizione del bambino', secs: 60, cue: 'Seduto sui talloni, braccia avanti a terra, fronte giù. Respira nella schiena.' },
      ...stretchPost.slice(0, 7),
      { name: 'Figura 4 a terra', secs: 60, cue: 'Sdraiato, caviglia sul ginocchio opposto, tira la gamba verso il petto. Cambia lato a metà.' },
    ] },
    { id: 'schiena', title: 'Schiena e anche', mins: 8, items: [
      { name: 'Gatto-mucca', secs: 60, cue: 'A quattro zampe, alterna schiena arcuata e arrotondata seguendo il respiro.' },
      { name: 'Posizione del bambino', secs: 60, cue: 'Seduto sui talloni, braccia avanti, fronte giù. Lascia andare la zona lombare.' },
      { name: 'Torsione da sdraiato', secs: 60, cue: 'Sdraiato, porta le ginocchia piegate da un lato e lo sguardo dall\'altro. Cambia lato a metà.' },
      { name: 'Ginocchia al petto', secs: 45, cue: 'Abbraccia le ginocchia e dondola piano a destra e sinistra.' },
      { name: 'Figura 4 a terra', secs: 60, cue: 'Caviglia sul ginocchio opposto, tira verso il petto. Cambia lato a metà.' },
      { name: 'Flessore anca destro', secs: 40, cue: 'Affondo basso col ginocchio destro a terra, bacino avanti.' },
      { name: 'Flessore anca sinistro', secs: 40, cue: 'Cambia lato.' },
      { name: 'Femorali da sdraiato', secs: 60, cue: 'Sdraiato, una gamba tesa verso l\'alto tenuta dietro la coscia. Cambia a metà.' },
    ] },
    { id: 'risveglio', title: 'Risveglio rapido', mins: 4, items: [
      { name: 'Allungamento verso l\'alto', secs: 30, cue: 'In piedi, braccia in alto, allungati come per toccare il soffitto.' },
      { name: 'Circonduzioni braccia', secs: 30, cue: 'Cerchi ampi in avanti, poi all\'indietro.' },
      { name: 'Rotazioni del bacino', secs: 30, cue: 'Mani sui fianchi, cerchi ampi in un senso e poi nell\'altro.' },
      { name: 'Slanci delle gambe', secs: 40, cue: 'Tenendoti a qualcosa, slancia una gamba avanti e indietro. Cambia a metà.' },
      { name: 'Piegamento in avanti', secs: 30, cue: 'Ginocchia morbide, lasciati pendere in avanti e rilassa collo e braccia.' },
      { name: 'Gatto-mucca in piedi', secs: 40, cue: 'Mani sulle ginocchia, alterna schiena arcuata e arrotondata.' },
    ] },
  ];

  const breaths = [
    { id: 'diaframma', title: 'Respirazione diaframmatica', desc: 'La base: respirare con la pancia invece che col petto. Calma e scioglie le tensioni.', cycles: 30,
      pattern: [{ phase: 'in', secs: 4 }, { phase: 'out', secs: 6 }] },
    { id: 'coerenza', title: 'Coerenza cardiaca', desc: 'Sei respiri al minuto per 5 minuti. Ottima per scaricare dopo una giornata pesante.', cycles: 30,
      pattern: [{ phase: 'in', secs: 5 }, { phase: 'out', secs: 5 }] },
    { id: 'quadrata', title: 'Respirazione quadrata', desc: 'Quattro tempi uguali. Aiuta a concentrarsi e a mantenere la lucidità sotto pressione.', cycles: 15,
      pattern: [{ phase: 'in', secs: 4 }, { phase: 'hold', secs: 4 }, { phase: 'out', secs: 4 }, { phase: 'hold', secs: 4 }] },
    { id: 'sospiro', title: 'Sospiro fisiologico', desc: 'Doppia inspirazione dal naso e lunga espirazione dalla bocca. Il modo più rapido per calmarsi.', cycles: 8,
      pattern: [{ phase: 'in', secs: 2 }, { phase: 'in', secs: 1 }, { phase: 'out', secs: 6 }] },
    { id: '478', title: '4-7-8 per dormire', desc: 'Inspira 4, trattieni 7, espira 8. Da fare a letto, poche ripetizioni.', cycles: 4,
      pattern: [{ phase: 'in', secs: 4 }, { phase: 'hold', secs: 7 }, { phase: 'out', secs: 8 }] },
  ];


  // Mobilità: i primi 3 fanno da riscaldamento, 3–5 da chiusura della seduta C
  const mobility = [
    { id: 'braccia', name: 'Circonduzioni delle braccia', secs: 40, cue: 'Cerchi ampi in avanti, poi all\'indietro. Spalle lontane dalle orecchie.' },
    { id: 'bacino', name: 'Rotazioni del bacino', secs: 40, cue: 'Mani sui fianchi, cerchi ampi. A metà cambia verso.' },
    { id: 'slanci', name: 'Slanci delle gambe', secs: 40, cue: 'Tieniti a qualcosa e slancia una gamba avanti e indietro, morbida. Cambia a metà.' },
    { id: 'gattomucca', name: 'Gatto-mucca', secs: 45, cue: 'A quattro zampe: inspira inarcando la schiena, espira arrotondandola.' },
    { id: 'toracica', name: 'Rotazioni del busto a quattro zampe', secs: 50, cue: 'Una mano dietro la testa, porta il gomito verso il cielo e poi verso il braccio a terra. Cambia lato a metà.' },
    { id: 'squatprof', name: 'Squat profondo tenuto', secs: 40, cue: 'Scendi in squat più in basso che puoi, talloni a terra, gomiti che spingono le ginocchia fuori. Respira.' },
    { id: 'affrot', name: 'Affondo con rotazione', secs: 50, cue: 'Affondo in avanti, mano a terra, l\'altro braccio ruota verso il cielo. Cambia lato a metà.' },
    { id: '9090', name: 'Anche 90/90', secs: 50, cue: 'Seduto, una gamba piegata davanti e una di lato, entrambe a 90°. Busto dritto, poi cambia lato a metà.' },
    { id: 'spalleparete', name: 'Scivolate al muro', secs: 40, cue: 'Schiena e braccia al muro a W, fai scivolare le braccia in alto e giù senza staccarle.' },
  ];

  const cardio = [
    { id: 'marcia', name: 'Marcia veloce sul posto', cue: 'Ginocchia alte, braccia che spingono. Ritmo sostenuto ma senza saltare.' },
    { id: 'jack', name: 'Jumping jack', cue: 'Salta aprendo gambe e braccia, poi chiudi. Senza saltare: un passo laterale alla volta.' },
    { id: 'skip', name: 'Skip sul posto', cue: 'Corsa sul posto con ginocchia alte, atterra sugli avampiedi.' },
    { id: 'mountain', name: 'Mountain climber', cue: 'In posizione di piegamento, porta le ginocchia al petto alternandole. Bacino basso.' },
    { id: 'squatbraccia', name: 'Squat con allungo', cue: 'Squat e risalendo allunga le braccia in alto, sulle punte. Fluido e veloce.' },
    { id: 'burpee', name: 'Burpee senza salto', cue: 'Mani a terra, piedi indietro in plank, piedi avanti, in piedi. Senza piegamento né salto.' },
    { id: 'pugni', name: 'Pugni avanti veloci', cue: 'Gambe semipiegate, pugni rapidi alternati davanti a te. Addome stretto.' },
  ];


  // Cervicale: collo profondo, scapole e dorso. Tutto lento, mai nel dolore.
  const neck = [
    { id: 'mento', name: 'Retrazione del mento', secs: 60, cue: 'Seduto dritto, porta il mento indietro come per fare il doppio mento, senza abbassare la testa. Tieni 3 secondi, rilassa, ripeti.' },
    { id: 'annuire', name: 'Piccolo sì da sdraiato', secs: 60, cue: 'Sdraiato, ginocchia piegate. Fai un sì piccolissimo con la testa appoggiata, come per dirlo sottovoce, e tieni 5 secondi. Lavorano piano i muscoli profondi davanti al collo.' },
    { id: 'scapole', name: 'Scapole nelle tasche', secs: 60, cue: 'Porta le scapole indietro e in basso, verso le tasche dei pantaloni. Tieni 5 secondi e rilassa. Il collo resta lungo e morbido.' },
    { id: 'rotazioni', name: 'Rotazioni lente del collo', secs: 40, cue: 'Gira la testa piano a destra e a sinistra, solo fin dove non fa male. Niente cerchi completi.' },
    { id: 'isoavanti', name: 'Spinta leggera in avanti', secs: 40, cue: 'Mano sulla fronte: spingi la testa contro la mano senza muoverla, forza leggera, 5 secondi. Rilassa e ripeti.' },
    { id: 'isolato', name: 'Spinta leggera di lato', secs: 50, cue: 'Mano sulla tempia: spingi di lato senza muovere la testa, 5 secondi, forza leggera. A metà cambia lato.' },
    { id: 'libro', name: 'Apertura del libro', secs: 60, cue: 'Sdraiato su un fianco, ginocchia piegate, braccia avanti unite. Apri il braccio sopra verso l\'altro lato ruotando il busto, lo sguardo segue la mano. A metà cambia lato.' },
    { id: 'dorso', name: 'Estensione del dorso', secs: 45, cue: 'Seduto, mani dietro la testa, appoggia la parte alta della schiena allo schienale e apri il petto verso l\'alto. Il collo non spinge.' },
    { id: 'ytw', name: 'Y-T-W a terra lento', secs: 60, cue: 'A pancia in giù, braccia a Y, poi a T, poi a W, sollevandole appena e stringendo le scapole. Fronte appoggiata.' },
    { id: 'muro', name: 'Scivolate al muro', secs: 45, cue: 'Schiena e braccia al muro a W, fai scivolare le braccia in alto e giù senza staccarle. Mento leggermente indietro.' },
    { id: 'trapezio', name: 'Allungamento del trapezio', secs: 60, cue: 'Seduto, tieni il bordo della sedia con una mano e porta l\'orecchio opposto verso la spalla. Respira, niente strappi. A metà cambia lato.' },
    { id: 'elevatore', name: 'Naso verso l\'ascella', secs: 60, cue: 'Gira la testa di 45° e guarda verso l\'ascella, con la mano sulla testa che aiuta appena. Senti allungare dietro il collo. A metà cambia lato.' },
    { id: 'petto', name: 'Petto al muro', secs: 60, cue: 'Avambraccio al muro o a un palo, ruota piano il busto dall\'altra parte. A metà cambia lato.' },
  ];

  // Elasticità: 2 volte 30 secondi per lato sui muscoli principali (linee guida ACSM)
  const flex = [
    { id: 'femdx', name: 'Femorale destro', secs: 30, cue: 'Tallone destro su un gradino o panchina, gamba tesa, piegati in avanti dalle anche con la schiena lunga.' },
    { id: 'femsx', name: 'Femorale sinistro', secs: 30, cue: 'Cambia gamba: tallone su un rialzo, schiena lunga, piegati dalle anche.' },
    { id: 'anchedx', name: 'Flessore anca destro', secs: 30, cue: 'Affondo basso col ginocchio destro a terra, stringi il gluteo e porta il bacino avanti.' },
    { id: 'anchesx', name: 'Flessore anca sinistro', secs: 30, cue: 'Cambia lato: ginocchio sinistro a terra, gluteo stretto, bacino avanti.' },
    { id: 'polpdx', name: 'Polpaccio destro', secs: 30, cue: 'Mani al muro, gamba destra dietro tesa, tallone a terra.' },
    { id: 'polpsx', name: 'Polpaccio sinistro', secs: 30, cue: 'Cambia gamba: tallone a terra, gamba dietro tesa.' },
    { id: 'glutdx', name: 'Gluteo destro', secs: 30, cue: 'Sdraiato, caviglia destra sul ginocchio sinistro, tira la gamba sinistra verso il petto.' },
    { id: 'glutsx', name: 'Gluteo sinistro', secs: 30, cue: 'Cambia: caviglia sinistra sul ginocchio destro, tira verso il petto.' },
    { id: 'petto', name: 'Petto e spalle', secs: 30, cue: 'Intreccia le mani dietro la schiena, allunga le braccia e apri il petto. Spalle basse.' },
    { id: 'farfalla', name: 'Farfalla', secs: 30, cue: 'Seduto, piante dei piedi unite, ginocchia verso terra. Schiena dritta, puoi spingere piano coi gomiti.' },
    { id: 'quadx', name: 'Quadricipite destro', secs: 30, cue: 'In piedi, piede destro al sedere, ginocchia vicine, bacino avanti. Appoggiati se serve.' },
    { id: 'quasx', name: 'Quadricipite sinistro', secs: 30, cue: 'Cambia lato: piede sinistro al sedere.' },
    { id: 'spalladx', name: 'Spalla destra', secs: 30, cue: 'Porta il braccio destro teso davanti al petto e tienilo con l\'altro avambraccio.' },
    { id: 'spallasx', name: 'Spalla sinistra', secs: 30, cue: 'Cambia braccio: sinistro teso davanti al petto.' },
    { id: 'latodx', name: 'Fianco destro', secs: 30, cue: 'Braccio destro sopra la testa, piegati verso sinistra allungando tutto il fianco.' },
    { id: 'latosx', name: 'Fianco sinistro', secs: 30, cue: 'Braccio sinistro sopra la testa, piegati verso destra.' },
    { id: 'bambino', name: 'Posizione del bambino', secs: 30, cue: 'Seduto sui talloni, braccia avanti a terra, fronte giù. Respira nella schiena.' },
  ];

  const goals = [
    { id: 'addome', title: 'Addome', desc: 'Core forte: protegge la schiena e aiuta la corsa.', warm: true, rest: 30,
      slots: [{ move: 'core' }, { cardio: 'mountain' }, { move: 'core', off: -1 }, { move: 'glutei' }] },
    { id: 'gambe', title: 'Gambe e glutei', desc: 'La base per correre meglio e salire le scale senza fatica.', warm: true, rest: 35,
      slots: [{ move: 'gambe' }, { move: 'glutei' }, { cardio: 'squatbraccia' }, { move: 'gambe', off: -1 }] },
    { id: 'alta', title: 'Parte alta', desc: 'Petto, spalle, braccia e dorso, tutto a corpo libero.', warm: true, rest: 35,
      slots: [{ move: 'spinta' }, { move: 'schiena' }, { move: 'core' }, { move: 'spinta', off: -1 }] },
    { id: 'schiena', title: 'Schiena e postura', desc: 'Per chi passa ore seduto o alla guida.', warm: true, rest: 30,
      slots: [{ move: 'schiena' }, { mob: 'gattomucca' }, { move: 'schiena', off: -1 }, { mob: 'toracica' }, { mob: 'spalleparete' }] },
    { id: 'mobilita', title: 'Mobilità', desc: 'Articolazioni sciolte, movimenti più liberi.', warm: false,
      slots: ['braccia', 'bacino', 'gattomucca', 'toracica', 'squatprof', 'affrot', '9090', 'spalleparete', 'slanci'].map(m => ({ mob: m })) },
    { id: 'cardio', title: 'Cardio a corpo libero', desc: 'Fiato e calorie quando non puoi uscire a correre.', warm: true, cardio: true,
      slots: ['marcia', 'jack', 'skip', 'squatbraccia', 'mountain', 'pugni', 'burpee'].map(c => ({ cardio: c })) },
    { id: 'cervicale', title: 'Cervicale', desc: 'Collo e spalle più liberi: muscoli profondi del collo, scapole e dorso. Lento e mai nel dolore.', warm: false, tag: 'Cervicale',
      slots: ['mento', 'annuire', 'scapole', 'rotazioni', 'isoavanti', 'isolato', 'libro', 'dorso', 'ytw', 'muro', 'trapezio', 'elevatore', 'petto'].map(n => ({ neck: n })) },
    { id: 'elasticita', title: 'Elasticità', desc: 'I muscoli principali, 2 volte 30 secondi per lato. L\'ideale è ogni giorno.', warm: false, tag: 'Elasticità',
      slots: flex.flatMap(f => [{ flex: f.id }, { flex: f.id }]) },
    { id: 'scarico', title: 'Scarico', desc: 'Allungamenti lenti e respiro: per sciogliere tensioni dopo una giornata pesante.', warm: false,
      slots: [{ stretch: 'total' }], tailBreath: 'coerenza', tailSecs: 180 },
  ];

  const api = { moves, stretchPost, stretchSessions, breaths, mobility, cardio, goals, neck, flex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
