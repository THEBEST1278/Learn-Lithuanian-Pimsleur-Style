// The language this app teaches: Lithuanian. Everything the engine (app.js) needs to know about it is here.
//
// The pronunciation guide is made here from the spelling: Lithuanian is written almost exactly as it is said.
// The strong syllable is in capitals: ačiū A-choo, laba diena la-BA dye-NA.
//   a a, ą ah, e e (eh at the end), ę eh, ė ay, i i, y and į ee, o oh, u u, ū and ų oo;
//   ai igh, au ow, ei ey, ie ye, uo wo; an i before a, o or u only softens the consonant: kiau kyow, čia cha;
//   c is ts, č ch, š sh, ž zh, dž j, ch kh, j y; b, d, g, z and ž at the end are p, t, k, s and sh.
(function () {
  const lower = s => String(s).toLowerCase();
  const upper = s => String(s).toUpperCase();
  // Words said other than their letters suggest (short foreign words and names).
  const SAID = { wifi: 'VIGH-figh', sim: 'sim', wc: 'veh-TSEH', svapna: 'SVAP-na' };
  // The strong syllable. There is no rule for it: it can stand anywhere, and moves when a word changes. So every
  // word is listed here with its strong vowel as a capital.
  const STRESS = {};
  for (const w of "labA dienA lAbas sveIkas sveIka rYtas vAkaras mAno vArdas jOnas rūtA yrA jŪsų tAvo malonU susipažInti laIkotės laikaIsi sEkasi vIskas geraI Ačiū nėrA ikI pasimAtymo vIso gEro labAnakt atsiprašaU atlEiskite prašaU prAšom suprantU nesuprantU kAlbate Angliškai trupUtį kalbU lietUviškai kalbĖkite lėčiaU kArtą nežinaU žinaU rEiškia pasakYti žInoma vIenas keturI penkI šešI septynI aštuonI devynI dEšimt vienUolika dvYlika trYlika dvIdešimt trIsdešimt pEnkiasdešimt šImtas šimtaI tŪkstantis mEtų telefOno nUmeris kainUoja eUrų lItas eUrai brangU pigU galiU mokĖti kortelE grynaIsiais sĄskaitą gAuti čEkį maišElio nereIkia grąžOs neturiU pinigŲ bankomAtas išsikeIsti dOlerius prašYčiau vandEns norĖčiau arbAtos nOriu turiU laIko mOku negaliU užeIti reIkia pagAlbos tUrite nOri kavOs patInka mĖgstu kAvą nepatInka eIti nAmo kadA kodĖl kurIs eInate einI staliUką meniU vIeną arbAtą kavA šAltas vanduO rekomendUojate alaUs cUkraus pIenu užtEks labaI skanU sveikAtą tualEtas išsinEšti Alkanas alkanA gErti skanaUs dUona cepelInai kIbinai mėsA nevAlgau mėsOs vegetAras vegetArė žUvį vištIena kiaušInis vaIsiai daržOvės dAržas druskA pipIrai sriubA šaltIbarščiai saldumYnai alErgiškas riešutAms alErgiška kilogrAmą pomidOrų pUsę kilogrAmo svogŪnų šItas gAlite parOdyti kitOs spalvOs didEsnį dYdį pasimatUoti dairaUsi dIrbate uždarYta paImsiu šItą nUolaida stOtis tiEsiai kaIrę dEšinę kairėjE dešinėjE tolI netolI žemĖlapyje žemĖlapis pasiklYdau nueIti pIlį pilIs šaliA bažnYčios prIešais bAnką bIlietą kaUną kaUnas išvYksta traukinYs autobusU autobUsas važiUoja stOtį važiUoti stotElė sustOja troleibUsas taksI Adresu sustOkite perOnas vėlUoja užtrUks laisvA vietA Išlipu pažymĖti pAsas lagamIno sveikI atvYkę turIstas turIstė esU dArbo reikalaIs bŪsiu savAites skrYdis išėjImas įėjImas kortElės pIrmą apsistOsite apsistOsiu viEšbutyje rezervAciją kazlAusko vardU kazlauskIenė kazlauskAitė laIsvą kAmbarį vIenai nAkčiai pUsryčiai įskaičiUoti rAktą slaptAžodis slAptas žOdis kelIntą vAlandą išvYkti vIeno rAnkšluosčio rAnkšluostis rAnka kAršto neveIkia šIldymas kambarYs gražUs lIftas amErikos gyvenU lOndone amerikiEtis amerikiEtė mOkytojas mOkytoja studEntas studEntė mOkausi lietUvių kalbOs mOkotės močiUtė bUvo lietUvė mYliu lIetuvą gyvEnate vEdęs ištekĖjusi nevEdęs netekĖjusi šeimA žmonA vYras mamA tĖtis brOlis sesuO vyresnYsis brOlį sEseris vaikŲ sūnUs dukrA senElis dĖdė tetA draUgas draUgė dIdelė tėvaI gyvEna kaunE mUziką gamInti maIstą veikI savAitgalį savAitė gAlas lietUviškus fIlmus eInam kIną važiUojam Ežero skaitYti gerA mIntis žaidI krepšInį plaUkti pailsĖti pasikalbĖkim pasivAikščioti mĖgsti veIkti šiAndien rytOj vAkar porYt pirmAdienis pIrmas antrAdienis trečiAdienis ketvirtAdienis penktAdienis šeštAdienis sekmAdienis kokiA kItą savAitę kiekvIeną diEną rytE vakarE nAktį rytOjaus sekmAdienį laIsvas valandŲ pirmA valandA trečiA pUsė keturiŲ septyniŲ penkiOlika dviejŲ penkiOlikos kEturios penkiŲ minUčių valandOs pietŲ dabAr minutĖlę vėliaU vėlU šIlta kAršta šAlta lYja lietUs lietuvA pasiImk skĖtį snInga pUčia stiprUs vĖjas vAsara žiemA Oras šviEčia sAulė artĖja audrA laimIngas laimInga pavArgęs pavArgusi liŪdna nuobodU miEgo nerimAuju nesijAudink atsitIko pIktas piktA pasiIlgau tavĘs tavE užsiĖmęs užsiĖmusi skaUda gAlvą pIlvą negEra gYdytojo vaIstinė karščiUoju kArštas pEršalęs pEršalusi padĖkite kviEskite greItąją kOsulio geriaU jaUčiatės greičiaU pasveIk aliO skAmbina pakalbĖti eglE Eglė paskAmbink garsiaU suklYdote nUmeriu parašYsiu žinUtę išsikrOvė telefOnas paskAmbinsiu negirdžiU bAnkas tIltas bažnYčia muziEjus tUrgus bIlietus miEstas nufotografUoti gAlima fotografUoti ligOninė Upė nerIes nerIs senAmiestyje sEnas diEvas telAimina diEvui meldžiUosi einU bažnYčią tikiU diEvą bIblija jĖzus krIstus tikĖjimas Amen linksmŲ kalĖdų kŪčios kalėdAitis velYkų margUčiai laimIngų naujŲjų vArdo jonInės ramYbė tikraI rimtaI puikU ohO šaunuOlis šaunuOlė negAli bŪti bŪtent manaU galbŪt svEikinu sakaI neįsivaizdUoju nAgi žiniA užeIk sĖskis nusiautI batUs šlepEtės bUtas virtUvėje jaUskis namiE kElkis piEtūs paruOšti padĖti išjUnk šviEsą viskĄ problEmą pAvogė telefOną polIcija darYti klaidA rYšio palIkite manE ramYbėje atsargiaI pAmečiau pinigInę paskubĖk mAnote patIko teisUs teisI netiesA tiesA nesU tIkras tikrA blogaI svarbU nesvarbU lEngva sunkU dIrbu biurE ligOninėje namŲ susitikImą vadOvas vEsti vadOvė prAdedu devIntą baigiU pEnktą dArbas kompiUteris dIdelis mAžas naUjas gEras blOgas gražU baltA juodA raudOna žaliA mĖlyna geltOna greItas lĖtas aUkštas žEmas švarUs kElias Ilgas spalvA nuėjaU mačiaU važiavaU dIrbau veikeI vAlgiau cepelinUs fIlmą pamiršaU nenuėjaU bUvote lietuvojE pErnai dienAs buvaU miegOjau mOkysiuosi kokiE planaI kitaIs mEtais ateIsiu neateIsiu darYsi pAžadu važiUosiu jŪros neringA susitInkam šeštAdienį ateIsi dArote daraI vAlgau skaitaU knYgą lAukiu vaIkas miEga gamIna Ieškau rAkto pakeliuI klausaUsi vairUoja dainUoja didEsnis gerEsnis geriAusias pigEsnio mažEsnis vIlnių daugiaU arbA mažiaU mėgstamiAusias kitOks labiaU aukštEsnis arbatA todĖl turĖsiu Irgi seniaI gyvEno karAlius pirmiAusia tadA paskuI staigA galiAusiai sutikaU žmoniŲ toliaU papAsakok sugrĮžti mIdų gĖriau midUs tOmas niEko tOkio šešerI kEturiasdešimt tUri tUrgų lOndono knygA lietUviška norĖsite skAnūs cepelInų vAlgai mĖsą vištIeną sriubOs dUonos Ieškote megztInio vIlnos šIltas tUrime raudOną žAlią žAlias eIkite žiūrĖkite Užupyje pAsą atvYkote bŪsite kambaryjE rAktas gYdytojas gYdytoja sEserys mažA mŪsų ateIk šeštAdienio fIlmas septIntą tUrim ateIs mamOs kOsėjate gErkite vAistus ilsĖkitės karščiUosite tIki naUją dArbą mĖnesį vestUvės tUrguje nesijAudinkite parašYkite vArdą nUmerį viEšbučio Adresą pagAlbą mUzika pabaigA puikI kurI gerEsnė gražI brangI pigI atrOdo senA kokiOs trAukiniu vAlgei pAžadi gaminU vIlnius gražEsnis pigEsnis alUs medumI ilsĖkis lIjo restorAną istOrija tŪkstančiai kAvai nežinaI kavAs žuviEs sriUbą daržOvių sŪrio mažEsnį parduotUvė viEšbutis autobUsų lagamInas viEšbutį naktIms vIlniuje mOkaisi vaikUs sEserį kaUno mOki žaidžiU pirmAdienį penktAdienio penktA aštUntą dvIdešimties nesnInga žiEmą skĖtis rAnką vAistų parašYk Eglės muziEjų bIbliją mEilė mEldžiamės kartU visAi šeImai šviesA polIciją nelabaI kalbA nelengvA manaI nedIrbu susitikImas dešImtą naUjo kompiUterio mašIną mĖlyną spAlvą buvaI dIrbsiu lAuksime geriU vaikaI skaitaI kalbĖti šitA tĖtį greitEsnis autobUsą ateIti vAlgyti Ėjome ilgA pAsaka gaidEliai bAltus žIrnius kŪlė vištElės malŪną nEšė gaidElis vištElė malŪnas tėvYne dIdvyrių žEme vardAn lietuvOs vienYbė težYdi tėvYnė dIdvyris tylI naktIs šventA ramŪs laukaI švEntas viEšpats ganYtojas netrŪksta žaliosE pIevose gUldo ramiŲ vandenŲ vEda ramUs medUs kItas gĖlė pIenas džiAzas džiaugiUosi cUkrus chOras nAmas matYti žinOti penkiAs automAtas žEmė lApas ėjImas šlUostyti krepšYs Antras trEčias pEnktas šEštas sEkmas geležInkelis geležInis gYdyti mOkyti ligOnis Inė vAistai vIrti nUotrauka trAukti pavAsaris kasdiEn mokyklA mOkslas darbinInkas tarmĖ rašYti rAštas rašYtojas pArašas išeIti įeIti kavInė arbAtinė nOsis ugnIs avIs dantIs sApnas atidarYta vėlUoju autobusE dešimtiEs kavInėje pIeno kiaušInių nepIrk vAkaro muziEjuje maIstas skanUs pigUs vaikEli sAko karščiUoji miegOk nuĖjo pasAkė pinigInė nerimAvo žOdžiai taUtiška giesmĖ naujA miEstą laIkas vIlniaus draugU dIrbi dIrba dIrbame mataU ateinU važiUoju išeinU užeinU lietUvis brolElis namElis minUtė minutĖlė pigiAusias kalbĖk rAsė rAšė mUsė mUšė sAkė šAkė ligA lYga lInas lYnas bUtų bŪtų putA pūtA mEta mėtA tAvas tĖvas sIena pEnas kopA kUopa jOdas jUodas Auksas".split(' ')) STRESS[lower(w)] = w;

  const VOW = { a: 'a', 'ą': 'ah', e: 'e', 'ę': 'eh', 'ė': 'ay', i: 'i', 'į': 'ee', y: 'ee', o: 'oh', u: 'u', 'ų': 'oo', 'ū': 'oo', ai: 'igh', au: 'ow', ei: 'ey', ui: 'uy', ie: 'ye', uo: 'wo', eu: 'eu', oi: 'oy' };
  const CONS = { c: 'ts', 'č': 'ch', 'š': 'sh', 'ž': 'zh', 'dž': 'j', dz: 'dz', ch: 'kh', j: 'y', w: 'v', q: 'k', x: 'ks' };
  const DEV = { b: 'p', d: 't', g: 'k', z: 's', 'ž': 'š', dz: 'c', 'dž': 'č' };
  const HUSH = new Set(['č', 'š', 'ž', 'dž', 'j']);
  const isV = c => c in VOW;
  // Where a word is two words grown together, two vowels stay apart: pa-im-siu, pa-si-im-ti.
  const APART = /^((?:ne)?pa)(im|ei|ie)|^(ne|į|iš|nu|at|už|pri)(i[mš]|ei)|(tu)(al)/;

  // The sounds of a word: pairs of vowels are one, and an i between a consonant and a, o or u only softens
  // the consonant (kiau- is kyow, čia is cha).
  function tokens(w) {
    const t = [], gap = (m => (m ? (m[1] || m[3] || m[5]).length : -1))(w.match(APART));
    for (let i = 0; i < w.length;) {
      const two = w.slice(i, i + 2), n = w[i + 1];
      if (w[i] === 'i' && i && !isV(w[i - 1]) && n && 'aąouųū'.includes(n)) { t.push('ʲ'); i++; continue; }
      if (['ch', 'dz', 'dž'].includes(two)) { t.push(two); i += 2; continue; }
      if (two.length === 2 && isV(two) && i + 1 !== gap) { t.push(two); i += 2; continue; }
      t.push(w[i]); i++;
    }
    if (DEV[t[t.length - 1]]) t[t.length - 1] = DEV[t[t.length - 1]];
    return t;
  }
  function split(w) {
    const t = tokens(w), at = t.map((x, i) => (isV(x) ? i : -1)).filter(i => i >= 0);
    if (at.length < 2) return { g: [t], at };
    const cut = at.slice(1).map((v, k) => {
      let c = v; if (t[c - 1] === 'ʲ') c--;
      if (c - 1 > at[k]) c--;
      if (c - 1 > at[k] && (t[c] === 'r' ? /^[bpdtkg]$/ : t[c] === 'l' ? /^[bpkg]$/ : /^$/).test(t[c - 1])) c--;   // pa-pras-tai, pu-blika
      return c;
    });
    return { g: [0, ...cut].map((c, i) => t.slice(c, cut[i])), at };
  }
  function spell(t) {
    let r = '';
    t.forEach((x, i) => {
      const p = t[i - 1];
      if (x === 'ʲ') r += HUSH.has(p) ? '' : 'y';
      else if (x === 'ie' && (p === 'j' || HUSH.has(p))) r += p === 'j' ? 'e' : 'ye';
      else if (x === 'o' && t[i + 1] === 'j' && i + 2 === t.length) r += 'o';
      else if (isV(x)) r += (x === 'e' && i === t.length - 1) ? 'eh' : VOW[x];
      else r += CONS[x] || x;
    });
    return r;
  }
  function word(wd) {
    if (!/\p{L}/u.test(wd)) return wd;
    return wd.split('-').filter(Boolean).map(p => {
      const w = lower(p);
      if (SAID[w]) return SAID[w];
      if (/^[A-ZČŠŽ]$/.test(p) && !'AEIOUYĮ'.includes(p)) return p;
      const { g } = split(w), n = g.length;
      let k = -1;
      if (n > 1 && STRESS[w]) {
        const at = [...STRESS[w]].findIndex(c => c !== lower(c));
        let seen = 0;
        g.forEach((x, i) => { const len = x.reduce((m, c) => m + (c === 'ʲ' ? 1 : c.length), 0); if (k < 0 && at < seen + len) k = i; seen += len; });
      }
      return g.map(spell).map((x, i) => (n > 1 && i === k ? upper(x) : x)).join('-');
    }).join('-');
  }
  // Names keep their capital when they start a sentence (any other capital there is lowered, so a word
  // has one recording and one meaning however it is written). tools/lt.py reads this list too.
  const NAMES = ['jonas', 'rūta', 'rūtos', 'tomas', 'eglė', 'egle', 'eglės', 'kazlauskas', 'kazlausko', 'vilnius', 'vilnių', 'vilniuje', 'vilniaus', 'kaunas', 'kauną', 'kaune', 'kauno', 'londonas', 'londone', 'londono', 'lietuva', 'lietuvą', 'lietuvoje', 'lietuvos', 'amerika', 'amerikos', 'užupis', 'užupyje', 'neris', 'neries', 'neringa', 'trakai', 'dievas', 'dievą', 'dievui', 'dievo', 'biblija', 'bibliją', 'jėzus', 'kristus', 'viešpats', 'kalėdų', 'kalėdos', 'velykų', 'velykos', 'kūčios', 'joninės'];
  const LET = 'A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž';
  const WORD = new RegExp(`[${LET}]+(?:['’][${LET}]+)?(?:-[${LET}]+)*`, 'g');

  const api = {
    code: 'lt',
    bcp47: 'lt-LT',
    name: 'Lithuanian',
    dir: 'ltr',
    // The two people in every conversation (Microsoft's voices Leonas and Ona, until native
    // recordings replace them).
    speakers: { male: 'Jonas', female: 'Rūta' },
    testPhrase: 'Laba diena! Kaip laikotės?',
    notLetters: new RegExp(`[^${LET}'’-]`, 'g'),
    wordRe: new RegExp(`[${LET}]`),
    // The guide has one unit per word.
    romUnit: /[^\s—–]+/g,
    plainReading: false,
    stripPoints: s => s,
    lower,
    upper,
    // Speech recognition: compare without capitals or punctuation.
    speechNorm: s => lower(s).replace(/[\s.,!?…'’"“”«»:;()—–-]/g, ''),
    syncUrl: 'https://lithuanian-ear-sync.businessempire767.workers.dev',

    // Letters › Sounds: which characters of `text` spell the sound of the card `it` (it.spell: the ways
    // to write it, e.g. ['ch', 'dz', 'dž', 'ie', 'uo', 'ai', 'au', 'ei']).
    part(it, text) {
      const on = [...text].map(() => false);
      const low = lower(text);
      for (const s of it.spell || [lower(it.th)]) {
        let i = low.indexOf(s);
        while (i >= 0) { for (let k = i; k < i + s.length; k++) on[k] = true; i = low.indexOf(s, i + 1); }
      }
      return on;
    },

    // The Sounds tab: what the letters say, and how words are built.
    letters: {
      tab: 'Sounds',
      kinds: { vowel: 'sound', cons: 'sound', end: 'sound', spell: 'spelling' },
      intro: k => 'This is said like this:',
      ask: k => 'How do you say this?',
      which: k => 'Which letters spell this sound? Picture them.',
      soundAsk: it => 'How is this said?',
      soundIntro: n => `${n} sounds, a few new ones each round`,
      spoken: true,
      today: 'Five minutes on Lithuanian sounds and spelling.',
    },

    // The pronunciation guide: English letters, one unit per word, the stressed syllable in capitals.
    romanize(text) {
      return String(text || '').replace(WORD, w => word(w)).replace(/[“”]/g, '"');
    },
    // The key of a word's own recording and meaning: the word itself, with the capital lowered when it
    // is only there because the sentence starts (not for names).
    wordKey(text, from, to) {
      const w = text.slice(from, to).replace(api.notLetters, '').replace(/^[-'’]+|[-'’]+$/g, '');
      const at = from + Math.max(0, text.slice(from, to).search(api.wordRe));
      const before = text.slice(0, at).replace(/[\s"“”'()—–-]+$/, '');
      const starts = !before || /[.!?…:]$/.test(before);
      const bare = lower(w).replace(/['’].*$/, '');
      return starts && /^[A-ZĄČĘĖĮŠŲŪŽ]/.test(w) && !NAMES.includes(bare) && !/^[A-ZĄČĘĖĮŠŲŪŽ]{2,}$/.test(w) ? lower(w.charAt(0)) + w.slice(1) : w;
    },
    // Syllables of a word: [{ ch, text, stressed }] (text in the guide).
    syllables(w) { return word(w).split('-').map((s, i, a) => ({ ch: a.length === 1 ? w : '', text: lower(s), stressed: a.length < 2 || s !== lower(s) })); },
    word,

    // Lithuanian changes for who is speaking and who is spoken to: aš {alkanas|alkana}, I'm hungry (a man, a woman);
    // ar tu {>alkanas|alkana}, are you hungry (to a man, to a woman).
    //   {m|f}      the speaker's form: male | female
    //   {>m|f}     the listener's form: to a man | to a woman
    fillForms(s, speakerFemale, listenerFemale) {
      return s
        .replace(/\{>([^|{}]*)\|([^|{}]*)\}/g, (m, man, woman) => (listenerFemale ? woman : man))
        .replace(/\{([^|{}>]*)\|([^|{}]*)\}/g, (m, man, woman) => (speakerFemale ? woman : man));
    },
  };
  if (typeof window !== 'undefined') window.LANG = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
