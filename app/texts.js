// Short texts to read (Letters › Read › Short texts): signs, messages and a story, from words of the course.
// after: the unit that has most of its words. voice: who reads it ('male', 'female'; null: the learner's own voice).
//   lines: [Lithuanian, pronunciation guide, meaning]   (guide: null, from app/lang.js at the end of this file)
//   questions: [question, right answer, wrong, wrong]; a number stands for that line of the text (0: the first)
window.TEXTS = [
  { key: "signs", level: "A1", after: "directions", voice: null, title: "Signs in town", kind: "Signs", lines: [
    ["atidaryta", null, "Open"],
    ["šiandien uždaryta", null, "Closed today"],
    ["išėjimas", null, "Exit"],
    ["WC", null, "Toilet"],
    ["vaistinė", null, "Pharmacy"],
  ], questions: [
    ["Which sign shows the way out?", 2, 0, 4],
    ["You have a headache. Which sign do you look for?", 4, 3, 2],
    ["Which one tells you to come back tomorrow?", 1, 0, 3],
  ] },
  { key: "hello-note", level: "A1", after: "about-you", voice: "female", title: "Rūta introduces herself", kind: "An introduction", lines: [
    ["laba diena! mano vardas Rūta.", null, "Hello! My name is Rūta."],
    ["gyvenu Vilniuje.", null, "I live in Vilnius."],
    ["man trisdešimt metų, aš mokytoja.", null, "I'm thirty, and I'm a teacher."],
    ["esu ištekėjusi ir turiu du vaikus.", null, "I'm married and I have two children."],
    ["mėgstu muziką.", null, "I like music."],
  ], questions: [
    ["How old is Rūta?", "Thirty", "Twenty", "Fifty"],
    ["What is her job?", "She's a teacher", "She's a doctor", "She's a student"],
    ["How many children does she have?", "Two", "One", "Three"],
  ] },
  { key: "late-friend", level: "A1", after: "telling-time", voice: "male", title: "A friend who's late", kind: "A message", lines: [
    ["labas! atsiprašau, vėluoju.", null, "Hi! Sorry, I'm late."],
    ["labai lyja.", null, "It's raining a lot."],
    ["aš autobuse.", null, "I'm on the bus."],
    ["po dešimties minučių būsiu kavinėje.", null, "I'll be at the café in ten minutes."],
    ["aš labai alkanas! iki!", null, "I'm very hungry! See you soon!"],
  ], questions: [
    ["What's the weather like?", "It's raining", "It's sunny", "It's snowing"],
    ["How is your friend coming?", "By bus", "By train", "On foot"],
    ["Where are you meeting?", "At the café", "At the station", "At the hotel"],
  ] },
  { key: "shopping-list", level: "A1", after: "market", voice: "female", title: "A shopping list", kind: "A note", lines: [
    ["eik į turgų, prašau.", null, "Please go to the market."],
    ["mums reikia duonos, pieno ir kiaušinių.", null, "We need bread, milk and eggs."],
    ["ir kilogramo pomidorų.", null, "And a kilo of tomatoes."],
    ["nepirk žuvies: ji labai brangi.", null, "Don't buy fish: it's too expensive."],
    ["ačiū! iki vakaro.", null, "Thank you! See you this evening."],
  ], questions: [
    ["How many tomatoes should you buy?", "One kilo", "Half a kilo", "Two kilos"],
    ["What should you not buy?", "Fish", "Eggs", "Bread"],
    ["When will you see each other?", "This evening", "Tomorrow", "On Sunday"],
  ] },
  { key: "trip-message", level: "A2", after: "past", voice: "female", title: "A message from Kaunas", kind: "A message", lines: [
    ["labas! dabar aš Kaune.", null, "Hi! I'm in Kaunas now."],
    ["aš čia pirmą kartą, ir čia labai gražu.", null, "This is my first time here, and it's very beautiful."],
    ["vakar buvau muziejuje.", null, "Yesterday I went to the museum."],
    ["maistas labai skanus ir pigus.", null, "The food is very good, and it's cheap."],
    ["rytoj lis, todėl būsiu viešbutyje.", null, "Tomorrow it will rain, so I'm staying at the hotel."],
    ["pasiilgau tavęs!", null, "I miss you!"],
  ], questions: [
    ["What did your friend do yesterday?", "Went to the museum", "Went to the market", "Went to the beach"],
    ["How is the food?", "Good and cheap", "Good but expensive", "Not very good"],
    ["Why stay at the hotel tomorrow?", "It will rain", "It will be too hot", "The museum is closed"],
  ] },
  { key: "get-well", level: "A2", after: "health", voice: "female", title: "A message from Grandma", kind: "A message", lines: [
    ["labas, vaikeli! kaip šiandien laikaisi?", null, "Hello, my dear! How are you today?"],
    ["mama sako, kad tu karščiuoji.", null, "Your mum says you have a fever."],
    ["gerk arbatą ir daug miegok.", null, "Drink tea and sleep a lot."],
    ["rytoj neik į darbą.", null, "Don't go to work tomorrow."],
    ["meldžiuosi už tave.", null, "I'm praying for you."],
    ["greičiau pasveik! telaimina tave Dievas!", null, "Get well soon. God bless you!"],
  ], questions: [
    ["What does Mum say?", "You have a fever", "You have a headache", "You're late"],
    ["What should you drink?", "Tea", "Coffee", "Milk"],
    ["What shouldn't you do tomorrow?", "Go to work", "Sleep a lot", "Drink tea"],
  ] },
  { key: "lost-wallet", level: "A2", after: "story", voice: null, title: "The lost wallet", kind: "A story", lines: [
    ["vieną dieną Eglė nuėjo į turgų.", null, "One day Eglė went to the market."],
    ["staiga ji pasakė: \"kur mano piniginė?\"", null, "Suddenly she said: “Where is my wallet?”"],
    ["ji labai nerimavo.", null, "She was very worried."],
    ["vienas vyras pasakė: \"ar čia jūsų piniginė?\"", null, "A man said: “Is this your wallet?”"],
    ["\"taip! ačiū!\" pasakė Eglė.", null, "“Yes! Thank you!” said Eglė."],
    ["galiausiai ji buvo laiminga. \"ačiū Dievui!\"", null, "In the end she was happy. “Thank God!”"],
  ], questions: [
    ["Where did Eglė go?", "To the market", "To the bank", "To the hotel"],
    ["What was missing?", "Her wallet", "Her phone", "Her key"],
    ["Who had it?", "A man", "A friend", "Her husband"],
  ] },
];
for (const t of window.TEXTS) for (const l of t.lines) if (!l[1]) l[1] = window.LANG.romanize(l[0]);
