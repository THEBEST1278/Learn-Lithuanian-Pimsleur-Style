// New sentences for the listening drill (Listen › New sentences): things the learner has never heard,
// built only from words they already know. Not taught anywhere else, not on a review schedule.
// One set per unit, unlocked when that unit's words have been learned. The sentences in a set are close
// to each other on purpose: the wrong answers offered for one are the meanings of the others.
//   [Lithuanian, pronunciation guide, meaning]   (guide: null, from app/lang.js at the end of this file)
// node tools/check_course.js checks these too.
(() => {
const S = (unit, ...items) => ({ unit, items: items.map(([th, en]) => [th, null, en]) });
window.SENTENCES = [
  S("greetings", ["Mano vardas Eglė.", "My name is Eglė."], ["Gerai, ačiū, o tu?", "Fine, thank you, and you?"], ["Laba diena, kaip laikotės?", "Hello, how are you?"], ["Labanakt, iki pasimatymo!", "Good night, see you!"]),
  S("getting-by", ["Atsiprašau, nesuprantu.", "Excuse me, I don't understand."], ["Ar truputį kalbate angliškai?", "Do you speak a little English?"], ["Dar kartą ir lėčiau, prašau.", "Once more and more slowly, please."], ["Žinau, ką tai reiškia.", "I know what it means."]),
  S("numbers", ["Dvidešimt penki.", "Twenty-five."], ["Trisdešimt aštuoni.", "Thirty-eight."], ["Man penkiasdešimt metų.", "I'm fifty years old."], ["Du tūkstančiai trys šimtai.", "Two thousand three hundred."]),
  S("money", ["Kiek kainuoja kava?", "How much is the coffee?"], ["Tai labai brangu.", "That's very expensive."], ["Neturiu kortelės.", "I don't have a card."], ["Kur čia yra bankomatas?", "Where is there a cash machine here?"]),
  S("want-have-can", ["Noriu arbatos.", "I want some tea."], ["Neturiu laiko kavai.", "I don't have time for coffee."], ["Ar galiu gauti vandens?", "Can I have some water?"], ["Ar turi eiti?", "Do you have to go?"]),
  S("question-words", ["Kas ten?", "Who is there?"], ["Kada eini namo?", "When are you going home?"], ["Kodėl nežinai?", "Why don't you know?"], ["Iš kur Eglė?", "Where is Eglė from?"]),
  S("cafe", ["Dvi kavas, prašau.", "Two coffees, please."], ["Arbata su pienu ir be cukraus.", "Tea with milk and without sugar."], ["Dar vieną alaus.", "One more beer."], ["Staliuką trims, prašau.", "A table for three, please."]),
  S("food", ["Nevalgau žuvies.", "I don't eat fish."], ["Mėgstu sriubą.", "I like soup."], ["Ar turite daržovių?", "Do you have vegetables?"], ["Duonos ir sūrio, prašau.", "Bread and cheese, please."]),
  S("market", ["Kiek kainuoja šitas?", "How much is this one?"], ["Ar turite mažesnį dydį?", "Do you have a smaller size?"], ["Kilogramą svogūnų, prašau.", "A kilo of onions, please."], ["Parduotuvė uždaryta.", "The shop is closed."]),
  S("directions", ["Bankas yra dešinėje.", "The bank is on the right."], ["Ar viešbutis toli?", "Is the hotel far?"], ["Eikite tiesiai, o tada į dešinę.", "Go straight on and then right."], ["Bažnyčia yra priešais stotį.", "The church is opposite the station."]),
  S("transport", ["Kada išvyksta autobusas į Vilnių?", "When does the bus to Vilnius leave?"], ["Tris bilietus, prašau.", "Three tickets, please."], ["Autobusas vėluoja.", "The bus is late."], ["Kur yra autobusų stotelė?", "Where is the bus stop?"]),
  S("airport", ["Kur mano lagaminas?", "Where is my suitcase?"], ["Būsiu čia vieną savaitę.", "I'll be here one week."], ["Esu čia su šeima.", "I'm here with my family."], ["Man reikia taksi į viešbutį.", "I need a taxi to the hotel."]),
  S("hotel", ["Kambarį dviem naktims.", "A room for two nights."], ["Kur mano raktas?", "Where is my key?"], ["Neveikia liftas.", "The lift isn't working."], ["Kelintą valandą pusryčiai?", "What time is breakfast?"]),
  S("about-you", ["Gyvenu Vilniuje.", "I live in Vilnius."], ["Mano vyras mokytojas.", "My husband is a teacher."], ["Ar mokaisi lietuvių kalbos?", "Are you learning Lithuanian?"], ["Mano sesuo gyvena Londone.", "My sister lives in London."]),
  S("family", ["Mano brolis turi du vaikus.", "My brother has two children."], ["Čia mano senelis.", "This is my grandpa."], ["Ar turi seserį?", "Do you have a sister?"], ["Mano mama iš Kauno.", "My mum is from Kaunas."]),
  S("free-time", ["Ar moki gaminti?", "Can you cook?"], ["Savaitgalį žaidžiu krepšinį.", "At the weekend I play basketball."], ["Mėgstu plaukti.", "I like swimming."], ["Einam į kiną!", "Let's go to the cinema!"]),
  S("days", ["Rytoj šeštadienis.", "Tomorrow is Saturday."], ["Pirmadienį dirbu.", "On Monday I work."], ["Vakar buvo sekmadienis.", "Yesterday was Sunday."], ["Iki penktadienio!", "See you on Friday!"]),
  S("telling-time", ["Penkta valanda.", "It's five o'clock."], ["Filmas aštuntą.", "The film is at eight."], ["Ateisiu po dvidešimties minučių.", "I'll come in twenty minutes."], ["Pusė dviejų.", "It's half past one."]),
  S("weather", ["Rytoj bus gražus oras.", "Tomorrow the weather will be nice."], ["Šiandien nesninga.", "It isn't snowing today."], ["Žiemą čia labai šalta.", "In winter it's very cold here."], ["Kur mano skėtis?", "Where is my umbrella?"]),
  S("feelings", ["Kodėl tau liūdna?", "Why are you sad?"], ["Šiandien aš labai {pavargęs|pavargusi}.", "I'm very tired today."], ["Ar tu {>piktas|pikta}?", "Are you angry?"], ["Pasiilgau jūsų.", "I miss you."]),
  S("health", ["Ar tau skauda galvą?", "Does your head hurt?"], ["Man skauda ranką.", "My hand hurts."], ["Man reikia vaistų.", "I need medicine."], ["Šiandien man geriau.", "I'm better today."]),
  S("phone", ["Paskambink man rytoj.", "Call me tomorrow."], ["Parašyk man žinutę.", "Send me a message."], ["Kur mano telefonas?", "Where is my phone?"], ["Eglės nėra namie.", "Eglė is not at home."]),
  S("city", ["Kur čia yra ligoninė?", "Where is there a hospital here?"], ["Vilnius labai gražus miestas.", "Vilnius is a very beautiful city."], ["Vieną bilietą į muziejų, prašau.", "One ticket to the museum, please."], ["Tiltas netoli.", "The bridge is near."]),
  S("faith", ["Skaitau Bibliją kiekvieną dieną.", "I read the Bible every day."], ["Dievas yra meilė.", "God is love."], ["Meldžiamės kartu.", "We pray together."], ["Linksmų Kalėdų visai šeimai!", "Merry Christmas to the whole family!"]),
  S("reactions", ["Manau, kad ne.", "I don't think so."], ["Tai puiki mintis!", "That's a great idea!"], ["Galbūt tai tiesa.", "Maybe it's true."], ["Tu tikrai nežinai?", "You really don't know?"]),
  S("home", ["Mama virtuvėje.", "Mum is in the kitchen."], ["Ar nori dar arbatos?", "Do you want more tea?"], ["Pietūs buvo labai skanūs.", "Lunch was delicious."], ["Kur šviesa?", "Where is the light?"]),
  S("problems", ["Neveikia telefonas.", "The phone isn't working."], ["Pamečiau raktą.", "I've lost my key."], ["Padėkite man, prašau.", "Help me, please."], ["Kvieskite policiją!", "Call the police!"]),
  S("opinions", ["Tai nelabai svarbu.", "It isn't very important."], ["Lietuvių kalba nelengva.", "Lithuanian isn't easy."], ["Manau, kad tai tiesa.", "I think it's true."], ["O ką tu manai?", "And what do you think?"]),
  S("work", ["Mano vadovas iš Amerikos.", "My boss is from America."], ["Rytoj nedirbu.", "I'm not working tomorrow."], ["Susitikimas dešimtą valandą.", "The meeting is at ten."], ["Man reikia naujo kompiuterio.", "I need a new computer."]),
  S("describing", ["Ar turi naują mašiną?", "Do you have a new car?"], ["Vanduo šaltas.", "The water is cold."], ["Ta pilis labai sena.", "That castle is very old."], ["Mėgstu mėlyną spalvą.", "I like the colour blue."]),
  S("past", ["Vakar lijo.", "It rained yesterday."], ["Kur buvai?", "Where were you?"], ["Mačiau pilį.", "I saw the castle."], ["Pernai dirbau Vilniuje.", "Last year I worked in Vilnius."]),
  S("future", ["Rytoj dirbsiu.", "I'll be working tomorrow."], ["Kitais metais važiuosiu į Lietuvą.", "Next year I'll go to Lithuania."], ["Ar ateisi sekmadienį?", "Will you come on Sunday?"], ["Lauksime čia.", "We'll wait here."]),
  S("doing-now", ["Geriu kavą.", "I'm drinking coffee."], ["Vaikai miega.", "The children are sleeping."], ["Ką skaitai?", "What are you reading?"], ["Dabar negaliu kalbėti.", "I can't talk now."]),
  S("comparing", ["Šita kava geresnė.", "This coffee is better."], ["Mano brolis aukštesnis už tėtį.", "My brother is taller than dad."], ["Traukinys greitesnis už autobusą.", "The train is faster than the bus."], ["Kur geriausias alus?", "Where is the best beer?"]),
  S("connectors", ["Noriu ateiti, bet neturiu laiko.", "I want to come, but I have no time."], ["Noriu valgyti ir gerti.", "I'm hungry and thirsty."], ["Jei turi laiko, paskambink man.", "If you have time, call me."], ["Neateisiu, nes lyja.", "I won't come, because it's raining."]),
  S("story", ["Vieną dieną važiuosiu į Vilnių.", "One day I'll go to Vilnius."], ["Galiausiai oras buvo gražus.", "In the end the weather was nice."], ["Tada ėjome namo.", "Then we went home."], ["Tai ilga pasaka.", "That's a long fairy tale."]),
];
for (const set of window.SENTENCES) for (const it of set.items) it[1] = window.LANG.romanize(it[0]);
})();
