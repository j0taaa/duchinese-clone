import { columns } from "@/lib/feed/shorts";
import { asSection, episodes, readingEdition } from "@/lib/feed/episodes";
import { mapHskLevelToStoryLevel, type SeedStory } from "@/lib/stories";

// Bundled starter lessons. Server-only data: kept out of lib/stories.ts so client components
// that import story helpers do not ship the full story texts.
const lessons: Omit<SeedStory, "hanziText" | "pinyinText" | "englishTranslation">[] = [
  {
    slug: "morning-market",
    title: "早上的菜市场",
    titleTranslation: "Passing Through the Morning Market",
    type: "story",
    hskLevel: "1",
    level: "beginner",
    summary:
      "Lin walks through a neighborhood market before breakfast and notices how the city wakes up around her.",
    excerpt: "林娜早上七点去菜市场。市场里很热闹，很多人都在买菜。",
    sections: [
      {
        hanzi: "林娜早上七点去菜市场。市场里很热闹，很多人都在买菜。",
        pinyin:
          "Lín Nà zǎo shang qī diǎn qù cài shì chǎng. Shì chǎng lǐ hěn rè nao, hěn duō rén dōu zài mǎi cài.",
        english:
          "At seven in the morning, Lin Na goes to the produce market. It is lively there, and many people are buying vegetables.",
      },
      {
        hanzi: "一个老爷爷在卖橘子，一个阿姨在卖豆腐，空气里还有刚做好的包子味。",
        pinyin:
          "Yí ge lǎo yé ye zài mài jú zi, yí ge ā yí zài mài dòu fu, kōng qì lǐ hái yǒu gāng zuò hǎo de bāo zi wèi.",
        english:
          "One grandfather is selling tangerines, one auntie is selling tofu, and the air still carries the smell of freshly made steamed buns.",
      },
      {
        hanzi: "林娜买了西红柿、鸡蛋和一点青菜。她觉得这样的早晨很舒服，也很有生活气息。",
        pinyin:
          "Lín Nà mǎi le xī hóng shì, jī dàn hé yì diǎn qīng cài. Tā jué de zhè yàng de zǎo chen hěn shū fu, yě hěn yǒu shēng huó qì xī.",
        english:
          "Lin Na buys tomatoes, eggs, and a little green vegetable. She feels mornings like this are comforting and full of everyday life.",
      },
    ],
  },
  {
    slug: "coffee-chat",
    title: "咖啡店里的对话",
    titleTranslation: "Can I Walk With You After Coffee?",
    type: "dialogue",
    hskLevel: "2",
    level: "elementary",
    summary:
      "Two friends meet after work and decide how to spend a free evening in the city.",
    excerpt: "下班以后，安娜和小王一起去咖啡店。安娜问：“你今天累不累？”",
    sections: [
      {
        hanzi: "下班以后，安娜和小王一起去咖啡店。安娜问：“你今天累不累？”",
        pinyin:
          "Xià bān yǐ hòu, Ān Nà hé Xiǎo Wáng yì qǐ qù kā fēi diàn. Ān Nà wèn: nǐ jīn tiān lèi bu lèi?",
        english:
          "After work, Anna and Xiao Wang go to a coffee shop together. Anna asks, 'Are you tired today?'",
      },
      {
        hanzi: "小王说：“有一点，不过我还是想出去走走。最近天气很好，晚上不冷也不热。”",
        pinyin:
          "Xiǎo Wáng shuō: yǒu yì diǎn, bú guò wǒ hái shì xiǎng chū qù zǒu zou. Zuì jìn tiān qì hěn hǎo, wǎn shang bù lěng yě bù rè.",
        english:
          "Xiao Wang says, 'A little, but I still want to go for a walk. The weather has been great lately, and the evenings are neither cold nor hot.'",
      },
      {
        hanzi: "安娜笑着说：“那我们先喝咖啡，再去河边散步吧。”小王点点头，说这个主意很好。",
        pinyin:
          "Ān Nà xiào zhe shuō: nà wǒ men xiān hē kā fēi, zài qù hé biān sàn bù ba. Xiǎo Wáng diǎn diǎn tóu, shuō zhè ge zhǔ yi hěn hǎo.",
        english:
          "Anna smiles and says, 'Then let’s drink coffee first and walk by the river afterward.' Xiao Wang nods and says it is a great idea.",
      },
    ],
  },
  {
    slug: "rainy-notes",
    title: "下雨天的日记",
    titleTranslation: "A Rainy Afternoon Journal",
    type: "journal",
    hskLevel: "3",
    level: "intermediate",
    summary:
      "A short reflective diary entry about rain, staying inside, and finding a slower rhythm for the day.",
    excerpt: "今天下午一直下雨，所以我没有出去跑步。我坐在窗边，看着外面的树一点一点变湿。",
    sections: [
      {
        hanzi: "今天下午一直下雨，所以我没有出去跑步。我坐在窗边，看着外面的树一点一点变湿。",
        pinyin:
          "Jīn tiān xià wǔ yì zhí xià yǔ, suǒ yǐ wǒ méi yǒu chū qù pǎo bù. Wǒ zuò zài chuāng biān, kàn zhe wài miàn de shù yì diǎn yì diǎn biàn shī.",
        english:
          "It kept raining this afternoon, so I did not go out for a run. I sat by the window and watched the trees outside slowly become wet.",
      },
      {
        hanzi: "本来我觉得这样的天气有一点无聊，可是后来我泡了一杯茶，打开一本很久没有看的书，心情慢慢安静下来。",
        pinyin:
          "Běn lái wǒ jué de zhè yàng de tiān qì yǒu yì diǎn wú liáo, kě shì hòu lái wǒ pào le yì bēi chá, dǎ kāi yì běn hěn jiǔ méi yǒu kàn de shū, xīn qíng màn màn ān jìng xià lái.",
        english:
          "At first I thought weather like this was a little boring, but later I made tea, opened a book I had not read in a long time, and my mood gradually settled down.",
      },
      {
        hanzi: "有时候，不能出门也不一定是坏事。慢一点，反而能听见平常听不见的声音，也能看见自己真正想做什么。",
        pinyin:
          "Yǒu shí hou, bù néng chū mén yě bù yí dìng shì huài shì. Màn yì diǎn, fǎn ér néng tīng jiàn píng cháng tīng bú jiàn de shēng yīn, yě néng kàn jiàn zì jǐ zhēn zhèng xiǎng zuò shén me.",
        english:
          "Sometimes not being able to go out is not necessarily a bad thing. Slowing down can help you hear sounds you usually miss and notice what you truly want to do.",
      },
    ],
  },
  {
    slug: "subway-ride",
    title: "地铁上的小帮忙",
    titleTranslation: "A Small Favor on the Subway",
    type: "dialogue",
    hskLevel: "1",
    level: "beginner",
    summary:
      "A short subway encounter about helping someone find the right stop.",
    excerpt: "在地铁上，一个学生问林娜：“请问，人民广场是不是下一站？”",
    sections: [
      {
        hanzi: "在地铁上，一个学生问林娜：“请问，人民广场是不是下一站？”",
        pinyin:
          "Zài dì tiě shàng, yí ge xué sheng wèn Lín Nà: qǐng wèn, Rén mín Guǎng chǎng shì bu shì xià yí zhàn?",
        english:
          "On the subway, a student asks Lin Na, 'Excuse me, is People’s Square the next stop?'",
      },
      {
        hanzi: "林娜看了一眼地铁图，说：“对，下一站就是。你可以先准备下车。”",
        pinyin:
          "Lín Nà kàn le yì yǎn dì tiě tú, shuō: duì, xià yí zhàn jiù shì. Nǐ kě yǐ xiān zhǔn bèi xià chē.",
        english:
          "Lin Na glances at the subway map and says, 'Yes, the next stop is it. You can get ready to get off now.'",
      },
      {
        hanzi: "学生笑着说谢谢，又问出站以后怎么去博物馆。林娜告诉他，出站以后一直往前走，过一个路口就到了。",
        pinyin:
          "Xué sheng xiào zhe shuō xiè xie, yòu wèn chū zhàn yǐ hòu zěn me qù bó wù guǎn. Lín Nà gào su tā, chū zhàn yǐ hòu yì zhí wǎng qián zǒu, guò yí ge lù kǒu jiù dào le.",
        english:
          "The student smiles and says thanks, then asks how to get to the museum after exiting the station. Lin Na tells him to walk straight ahead, and it will be there after one intersection.",
      },
    ],
  },
  {
    slug: "park-lunch",
    title: "公园里的午饭",
    titleTranslation: "Lunch in the Park",
    type: "story",
    hskLevel: "2",
    level: "elementary",
    summary:
      "Coworkers bring lunch to the park and talk about why small breaks matter.",
    excerpt: "中午的时候，小王和同事带着午饭去公园。",
    sections: [
      {
        hanzi: "中午的时候，小王和同事带着午饭去公园。今天阳光很好，风也不大，所以大家都想在外面坐一会儿。",
        pinyin:
          "Zhōng wǔ de shí hou, Xiǎo Wáng hé tóng shì dài zhe wǔ fàn qù gōng yuán. Jīn tiān yáng guāng hěn hǎo, fēng yě bú dà, suǒ yǐ dà jiā dōu xiǎng zài wài miàn zuò yí huìr.",
        english:
          "At noon, Xiao Wang and his coworkers bring lunch to the park. The sunlight is nice and the wind is not strong, so everyone wants to sit outside for a while.",
      },
      {
        hanzi: "有人带了三明治，有人带了水果，还有人买了热豆浆。",
        pinyin:
          "Yǒu rén dài le sān míng zhì, yǒu rén dài le shuǐ guǒ, hái yǒu rén mǎi le rè dòu jiāng.",
        english:
          "Some people brought sandwiches, some brought fruit, and others bought hot soy milk.",
      },
      {
        hanzi: "小王说，在办公室附近有这样一个安静的地方，工作的时候会觉得轻松一点。",
        pinyin:
          "Xiǎo Wáng shuō, zài bàn gōng shì fù jìn yǒu zhè yàng yí ge ān jìng de dì fang, gōng zuò de shí hou huì jué de qīng sōng yì diǎn.",
        english:
          "Xiao Wang says that having a quiet place like this near the office makes work feel a little lighter.",
      },
    ],
  },
  {
    slug: "weekend-bookshelf",
    title: "周末整理书架",
    titleTranslation: "Reorganizing the Bookshelf",
    type: "journal",
    hskLevel: "3",
    level: "intermediate",
    summary:
      "A weekend reflection about cleaning, sorting old books, and remembering different stages of life.",
    excerpt: "这个周末，我没有安排太多事情，只想在家整理一下书架。",
    sections: [
      {
        hanzi: "这个周末，我没有安排太多事情，只想在家整理一下书架。",
        pinyin:
          "Zhè ge zhōu mò, wǒ méi yǒu ān pái tài duō shì qing, zhǐ xiǎng zài jiā zhěng lǐ yí xià shū jià.",
        english:
          "This weekend, I did not plan too many things and only wanted to organize the bookshelf at home.",
      },
      {
        hanzi: "平常总觉得没有时间，可是真的开始整理以后，才发现很多书已经很久没有碰过。",
        pinyin:
          "Píng cháng zǒng jué de méi yǒu shí jiān, kě shì zhēn de kāi shǐ zhěng lǐ yǐ hòu, cái fā xiàn hěn duō shū yǐ jīng hěn jiǔ méi yǒu pèng guò.",
        english:
          "I usually feel there is no time, but after really starting to tidy up, I realized many books had not been touched for a long time.",
      },
      {
        hanzi: "一本一本拿下来以后，我忽然觉得，书架不只是放书的地方，也像是在安静地记录过去几年的生活。",
        pinyin:
          "Yì běn yì běn ná xià lái yǐ hòu, wǒ hū rán jué de, shū jià bú zhǐ shì fàng shū de dì fang, yě xiàng shì zài ān jìng de jì lù guò qù jǐ nián de shēng huó.",
        english:
          "After taking them down one by one, I suddenly felt that a bookshelf is not just a place for books, but also quietly records the life of the past few years.",
      },
    ],
  },
  {
    slug: "first-visit-to-the-gym",
    title: "第一次去健身房",
    titleTranslation: "First Visit to the Gym",
    type: "story",
    hskLevel: "2",
    level: "elementary",
    summary:
      "A beginner's experience visiting a gym for the first time and learning how to use the equipment.",
    excerpt: "今天我第一次去健身房，心里有一点紧张。",
    sections: [
      {
        hanzi: "今天我第一次去健身房，心里有一点紧张。",
        pinyin: "Jīn tiān wǒ dì yī cì qù jiàn shēn fáng, xīn li yǒu yì diǎn jǐn zhāng.",
        english:
          "Today I went to the gym for the first time and felt a little nervous.",
      },
      {
        hanzi: "我不知道怎么用那些机器，所以请教练帮我。教练很耐心地教我，告诉我怎么跑步、怎么举重。",
        pinyin:
          "Wǒ bù zhī dào zěn me yòng nà xiē jī qì, suǒ yǐ qǐng jiào liàn bāng wǒ. Jiào liàn hěn nài xīn de jiāo wǒ, gào su wǒ zěn me pǎo bù, zěn me jǔ zhòng.",
        english:
          "I didn't know how to use those machines, so I asked the trainer to help me. The trainer patiently taught me how to run and how to lift weights.",
      },
      {
        hanzi: "虽然有点累，但是我觉得很开心。以后我要常常来，让自己变得更健康。",
        pinyin:
          "Suī rán yǒu diǎn lèi, dàn shì wǒ jué de hěn kāi xīn. Yǐ hòu wǒ yào cháng cháng lái, ràng zì jǐ biàn de gèng jiàn kāng.",
        english:
          "Although it was a bit tiring, I felt very happy. I will come often from now on to make myself healthier.",
      },
    ],
  },
  {
    slug: "learning-to-cook",
    title: "学做饭",
    titleTranslation: "Learning to Cook",
    type: "story",
    hskLevel: "1",
    level: "beginner",
    summary:
      "A simple story about trying to cook a meal at home for the first time.",
    excerpt: "我想学做饭，所以今天早上去了超市。",
    sections: [
      {
        hanzi: "我想学做饭，所以今天早上去了超市。我买了米、鸡蛋和一些青菜。",
        pinyin:
          "Wǒ xiǎng xué zuò fàn, suǒ yǐ jīn tiān zǎo shang qù le chāo shì. Wǒ mǎi le mǐ, jī dàn hé yì xiē qīng cài.",
        english:
          "I wanted to learn to cook, so I went to the supermarket this morning. I bought rice, eggs, and some vegetables.",
      },
      {
        hanzi: "回家后，我试着做炒饭。虽然味道不是特别好，但是我很开心，因为这是我第一次自己做的饭。",
        pinyin:
          "Huí jiā hòu, wǒ shì zhe zuò chǎo fàn. Suī rán wèi dào bú shì tè bié hǎo, dàn shì wǒ hěn kāi xīn, yīn wèi zhè shì wǒ dì yī cì zì jǐ zuò de fàn.",
        english:
          "After returning home, I tried to make fried rice. Although the taste wasn't especially good, I was very happy because this was the first meal I made by myself.",
      },
    ],
  },
  {
    slug: "late-night-convenience-store",
    title: "深夜便利店",
    titleTranslation: "Late Night at the Convenience Store",
    type: "story",
    hskLevel: "3",
    level: "intermediate",
    summary:
      "A quiet moment at a 24-hour convenience store during a sleepless night.",
    excerpt: "昨天晚上睡不着，我就出门走走，发现附近的便利店还开着。",
    sections: [
      {
        hanzi: "昨天晚上睡不着，我就出门走走，发现附近的便利店还开着。",
        pinyin:
          "Zuó tiān wǎn shang shuì bù zháo, wǒ jiù chū mén zǒu zou, fā xiàn fù jìn de biàn lì diàn hái kāi zhe.",
        english:
          "Last night I couldn't sleep, so I went out for a walk and found that the nearby convenience store was still open.",
      },
      {
        hanzi: "店里的灯光很亮，只有一个店员在看手机。我买了一瓶热茶和一个三明治，坐在窗边的位置。",
        pinyin:
          "Diàn lǐ de dēng guāng hěn liàng, zhǐ yǒu yí ge diàn yuán zài kàn shǒu jī. Wǒ mǎi le yì píng rè chá hé yí ge sān míng zhì, zuò zài chuāng biān de wèi zhi.",
        english:
          "The lights in the store were bright, and only one employee was looking at their phone. I bought a bottle of hot tea and a sandwich, sitting by the window.",
      },
      {
        hanzi: "看着外面空空的街道，突然觉得深夜的城市也有它安静的美。",
        pinyin:
          "Kàn zhe wài miàn kōng kōng de jiē dào, tū rán jué de shēn yè de chéng shì yě yǒu tā ān jìng de měi.",
        english:
          "Looking at the empty street outside, I suddenly felt that the late-night city also has its quiet beauty.",
      },
    ],
  },
  {
    slug: "a-different-route",
    title: "换一条路",
    titleTranslation: "A Different Route",
    type: "story",
    hskLevel: "4",
    level: "elementary",
    summary: "A broken bicycle leads Chen Yu to a quieter way home.",
    excerpt: "平时，陈宇总是骑车上班。今天车坏了，他只好提前出门。",
    sections: [
      {
        hanzi: "平时，陈宇总是骑车上班。今天车坏了，他只好提前出门，走到河边的公共汽车站。",
        pinyin: "Píng shí, Chén Yǔ zǒng shì qí chē shàng bān. Jīn tiān chē huài le, tā zhǐ hǎo tí qián chū mén, zǒu dào hé biān de gōng gòng qì chē zhàn.",
        english: "Chen Yu usually cycles to work. Today his bike broke, so he had to leave early and walk to the bus stop by the river.",
      },
      {
        hanzi: "等车的时候，他发现桥下有一条小路，路边开满了黄色的花。以前他每天经过这里，却从来没有注意过。",
        pinyin: "Děng chē de shí hou, tā fā xiàn qiáo xià yǒu yì tiáo xiǎo lù, lù biān kāi mǎn le huáng sè de huā. Yǐ qián tā měi tiān jīng guò zhè lǐ, què cóng lái méi yǒu zhù yì guo.",
        english: "While waiting, he spotted a path beneath the bridge lined with yellow flowers. He had passed this spot every day without ever noticing it.",
      },
      {
        hanzi: "下班以后，他沿着小路慢慢地走回家。虽然多花了十分钟，但是他觉得特别轻松。",
        pinyin: "Xià bān yǐ hòu, tā yán zhe xiǎo lù màn màn de zǒu huí jiā. Suī rán duō huā le shí fēn zhōng, dàn shì tā jué de tè bié qīng sōng.",
        english: "After work he took a slow walk home along the path. It took ten minutes longer, but he felt especially relaxed.",
      },
    ],
  },
  {
    slug: "a-borrowed-balcony",
    title: "借来的阳台",
    titleTranslation: "A Borrowed Balcony",
    type: "journal",
    hskLevel: "5",
    level: "intermediate",
    summary: "Two neighbors trade gardening skills for a little sunshine.",
    excerpt: "自从搬进这套朝北的房子，我就一直找不到合适的地方种菜。",
    sections: [
      {
        hanzi: "自从搬进这套朝北的房子，我就一直找不到合适的地方种菜。上个月，隔壁的刘阿姨主动提出把她家的阳台借给我用。",
        pinyin: "Zì cóng bān jìn zhè tào cháo běi de fáng zi, wǒ jiù yì zhí zhǎo bú dào hé shì de dì fang zhòng cài. Shàng ge yuè, gé bì de Liú ā yí zhǔ dòng tí chū bǎ tā jiā de yáng tái jiè gěi wǒ yòng.",
        english: "Since moving into this north-facing flat, I had struggled to find a good spot to grow vegetables. Last month my neighbor Auntie Liu offered me the use of her balcony.",
      },
      {
        hanzi: "她担心自己没经验，照顾不好这些植物。于是我们商量好，我负责浇水，她负责记录每天的变化。",
        pinyin: "Tā dān xīn zì jǐ méi jīng yàn, zhào gù bù hǎo zhè xiē zhí wù. Yú shì wǒ men shāng liang hǎo, wǒ fù zé jiāo shuǐ, tā fù zé jì lù měi tiān de biàn huà.",
        english: "She worried she lacked the experience to care for the plants. We agreed that I would water them and she would record the changes each day.",
      },
      {
        hanzi: "今天，我们终于收获了第一批西红柿。翻开她的笔记本，我才知道，原来每一棵苗都有自己的名字。",
        pinyin: "Jīn tiān, wǒ men zhōng yú shōu huò le dì yī pī xī hóng shì. Fān kāi tā de bǐ jì běn, wǒ cái zhī dào, yuán lái měi yì kē miáo dōu yǒu zì jǐ de míng zi.",
        english: "Today we finally picked our first tomatoes. Only when I opened her notebook did I discover that every seedling had a name.",
      },
    ],
  },
  {
    slug: "what-the-map-omitted",
    title: "地图上的空白",
    titleTranslation: "The Gap on the Map",
    type: "story",
    hskLevel: "6",
    level: "intermediate",
    summary: "A surveyor finds a neighborhood archive in an unlikely place.",
    excerpt: "负责绘制街区地图的许宁，对巷口那块空地始终心存疑惑。",
    sections: [
      {
        hanzi: "负责绘制街区地图的许宁，对巷口那块空地始终心存疑惑。档案里只有一行简短的备注，居民们却能一口气说出十几种用途。",
        pinyin: "Fù zé huì zhì jiē qū dì tú de Xǔ Níng, duì xiàng kǒu nà kuài kòng dì shǐ zhōng xīn cún yí huò. Dàng àn lǐ zhǐ yǒu yì háng jiǎn duǎn de bèi zhù, jū mín men què néng yì kǒu qì shuō chū shí jǐ zhǒng yòng tú.",
        english: "Xu Ning, who was mapping the neighborhood, was puzzled by a vacant lot at the mouth of an alley. The records held a single brief note, yet residents could reel off more than a dozen uses for it.",
      },
      {
        hanzi: "清晨，摊贩在此卸货。午后，老人围坐下棋。到了傍晚，一面斑驳的砖墙又成了露天电影院的银幕。",
        pinyin: "Qīng chén, tān fàn zài cǐ xiè huò. Wǔ hòu, lǎo rén wéi zuò xià qí. Dào le bàng wǎn, yí miàn bān bó de zhuān qiáng yòu chéng le lù tiān diàn yǐng yuàn de yín mù.",
        english: "At dawn, vendors unloaded their goods there. In the afternoon, older neighbors gathered to play chess. By evening, a weathered brick wall became the screen of an outdoor cinema.",
      },
      {
        hanzi: "许宁最终保留了那片空白，在地图背面附上了一张时间表。她希望读者能看见，同一片空间如何随着光线的推移而不断变换身份。",
        pinyin: "Xǔ Níng zuì zhōng bǎo liú le nà piàn kòng bái, zài dì tú bèi miàn fù shàng le yì zhāng shí jiān biǎo. Tā xī wàng dú zhě néng kàn jiàn, tóng yí piàn kōng jiān rú hé suí zhe guāng xiàn de tuī yí ér bú duàn biàn huàn shēn fèn.",
        english: "Xu Ning finally left the space blank and put a timetable on the back of the map. She wanted readers to see how a single space kept changing its identity as the light shifted.",
      },
    ],
  },
  {
    slug: "who-is-at-home",
    title: "谁在家？",
    titleTranslation: "Who’s Home?",
    type: "story",
    hskLevel: "1",
    level: "beginner",
    summary: "Someone at home answers the phone. Nobody should be there.",
    excerpt: "今天爸爸妈妈都不在家。我给家里打电话。",
    sections: [
      {
        hanzi: "今天爸爸妈妈都不在家。我给家里打电话。",
        pinyin: "Jīn tiān bà ba mā ma dōu bú zài jiā. Wǒ gěi jiā lǐ dǎ diàn huà.",
        english: "Mom and Dad are both out today. I call home.",
      },
      {
        hanzi: "“喂？”我问：“你是谁？”“我是小白。”",
        pinyin: "Wéi? Wǒ wèn: Nǐ shì shéi? Wǒ shì Xiǎo Bái.",
        english: "“Hello?” I ask, “Who is this?” “It’s Xiaobai.”",
      },
      {
        hanzi: "小白？小白是我的狗！",
        pinyin: "Xiǎo Bái? Xiǎo Bái shì wǒ de gǒu!",
        english: "Xiaobai? Xiaobai is my dog!",
      },
    ],
  },
  {
    slug: "one-more-bowl",
    title: "再来一碗",
    titleTranslation: "One More Bowl",
    type: "story",
    hskLevel: "2",
    level: "elementary",
    summary: "A dinner guest wants to be polite. Grandma has other plans.",
    excerpt: "第一次去女朋友家吃饭，我很紧张。她奶奶问我：“好吃吗？”",
    sections: [
      {
        hanzi: "第一次去女朋友家吃饭，我很紧张。她奶奶问我：“好吃吗？”",
        pinyin: "Dì yī cì qù nǚ péng you jiā chī fàn, wǒ hěn jǐn zhāng. Tā nǎi nai wèn wǒ: Hǎo chī ma?",
        english: "I was nervous at my first dinner with my girlfriend’s family. Her grandma asked, “Is it good?”",
      },
      {
        hanzi: "我说：“太好吃了！”奶奶笑了，又给了我一碗。",
        pinyin: "Wǒ shuō: Tài hǎo chī le! Nǎi nai xiào le, yòu gěi le wǒ yì wǎn.",
        english: "“It’s delicious!” I said. Grandma smiled and gave me another bowl.",
      },
      {
        hanzi: "吃到第五碗，我才知道，女朋友为什么一直不说话。",
        pinyin: "Chī dào dì wǔ wǎn, wǒ cái zhī dào, nǚ péng you wèi shén me yì zhí bù shuō huà.",
        english: "By the fifth bowl, I finally understood why my girlfriend had kept quiet.",
      },
    ],
  },
  {
    slug: "tomorrows-message",
    title: "明天的消息",
    titleTranslation: "A Message from Tomorrow",
    type: "story",
    hskLevel: "3",
    level: "intermediate",
    summary: "A text from my own number tells me to stay on the train.",
    excerpt: "地铁快到站了。我收到一条消息：“下一站，别下车。”",
    sections: [
      {
        hanzi: "地铁快到站了。我收到一条消息：“下一站，别下车。”",
        pinyin: "Dì tiě kuài dào zhàn le. Wǒ shōu dào yì tiáo xiāo xi: Xià yí zhàn, bié xià chē.",
        english: "The train was pulling in. A text arrived. “Don’t get off at the next stop.”",
      },
      {
        hanzi: "是我自己的号码。时间是明天晚上八点。",
        pinyin: "Shì wǒ zì jǐ de hào mǎ. Shí jiān shì míng tiān wǎn shang bā diǎn.",
        english: "It was from my own number. The time stamp said eight tomorrow evening.",
      },
      {
        hanzi: "门开了。站在门外的那个人，和我长得一模一样。",
        pinyin: "Mén kāi le. Zhàn zài mén wài de nà ge rén, hé wǒ zhǎng de yì mú yí yàng.",
        english: "The doors opened. The person standing outside looked exactly like me.",
      },
    ],
  },
  {
    slug: "the-wrong-floor",
    title: "多出来的一层",
    titleTranslation: "The Extra Floor",
    type: "story",
    hskLevel: "4",
    level: "intermediate",
    summary: "The elevator stops one floor above the roof.",
    excerpt: "我们住的楼只有十二层。昨晚，电梯却停在了十三层。",
    sections: [
      {
        hanzi: "我们住的楼只有十二层。昨晚，电梯却停在了十三层。",
        pinyin: "Wǒ men zhù de lóu zhǐ yǒu shí èr céng. Zuó wǎn, diàn tī què tíng zài le shí sān céng.",
        english: "Our building has only twelve floors. Last night the elevator stopped on the thirteenth.",
      },
      {
        hanzi: "门外是我小时候住过的房子。厨房里传来了妈妈的声音。",
        pinyin: "Mén wài shì wǒ xiǎo shí hou zhù guo de fáng zi. Chú fáng lǐ chuán lái le mā ma de shēng yīn.",
        english: "Outside was the home I grew up in. I heard Mom in the kitchen.",
      },
      {
        hanzi: "“快来吃饭！”我正要回答，一个小男孩从我身边跑了过去。那是十岁的我。",
        pinyin: "Kuài lái chī fàn! Wǒ zhèng yào huí dá, yí ge xiǎo nán hái cóng wǒ shēn biān pǎo le guò qu. Nà shì shí suì de wǒ.",
        english: "“Dinner’s ready!” Just as I was about to answer, a little boy ran past me. It was me at ten.",
      },
    ],
  },
  {
    slug: "the-missing-minute",
    title: "消失的一分钟",
    titleTranslation: "The Missing Minute",
    type: "story",
    hskLevel: "5",
    level: "intermediate",
    summary: "Every night at midnight, a minute disappears from the security footage.",
    excerpt: "连续七天，店里的监控录像都缺了午夜的第一分钟。",
    sections: [
      {
        hanzi: "连续七天，店里的监控录像都缺了午夜的第一分钟。老板决定亲自守夜。",
        pinyin: "Lián xù qī tiān, diàn lǐ de jiān kòng lù xiàng dōu quē le wǔ yè de dì yī fēn zhōng. Lǎo bǎn jué dìng qīn zì shǒu yè.",
        english: "For seven nights, the first minute after midnight was missing from the shop’s security footage. The owner decided to stay up and watch.",
      },
      {
        hanzi: "十二点整，一只猫跳上桌子，踩掉了电源。它熟练地打开抽屉，叼走了一条鱼干。",
        pinyin: "Shí èr diǎn zhěng, yì zhī māo tiào shàng zhuō zi, cǎi diào le diàn yuán. Tā shú liàn de dǎ kāi chōu ti, diāo zǒu le yì tiáo yú gān.",
        english: "At twelve sharp, a cat jumped on the desk and stepped on the power switch. It deftly opened a drawer and took a dried fish in its mouth.",
      },
      {
        hanzi: "临走前，它还不忘把电源重新打开。",
        pinyin: "Lín zǒu qián, tā hái bú wàng bǎ diàn yuán chóng xīn dǎ kāi.",
        english: "Before leaving, it even remembered to switch the power back on.",
      },
    ],
  },
  {
    slug: "the-unwritten-review",
    title: "未写完的书评",
    titleTranslation: "The Unfinished Review",
    type: "story",
    hskLevel: "6",
    level: "intermediate",
    summary: "A critic recognizes her own handwriting in a novel that hasn’t been published yet.",
    excerpt: "出版社寄来的样书里，夹着一篇尚未写完的书评。笔迹是我的。",
    sections: [
      {
        hanzi: "出版社寄来的样书里，夹着一篇尚未写完的书评。笔迹是我的，可我从没读过这部小说。",
        pinyin: "Chū bǎn shè jì lái de yàng shū lǐ, jiā zhe yì piān shàng wèi xiě wán de shū píng. Bǐ jì shì wǒ de, kě wǒ cóng méi dú guo zhè bù xiǎo shuō.",
        english: "Tucked inside the advance copy from the publisher was a half-written review. The handwriting was mine, yet I’d never read this novel.",
      },
      {
        hanzi: "书评在一句话中间戛然而止：“最荒谬的情节，莫过于主人公竟然相信……”",
        pinyin: "Shū píng zài yí jù huà zhōng jiān jiá rán ér zhǐ: Zuì huāng miù de qíng jié, mò guò yú zhǔ rén gōng jìng rán xiāng xìn...",
        english: "The review stopped abruptly in mid-sentence. “The most absurd twist is that the protagonist actually believes…”",
      },
      {
        hanzi: "我翻到小说的最后一页，接下去的半句话赫然印在纸上：“自己只是个读者。”",
        pinyin: "Wǒ fān dào xiǎo shuō de zuì hòu yí yè, jiē xià qu de bàn jù huà hè rán yìn zài zhǐ shàng: Zì jǐ zhǐ shì ge dú zhě.",
        english: "I turned to the last page of the novel. There, in print, was the rest of the sentence. “…that she’s just a reader.”",
      },
    ],
  },
];

for (const { slug, level, title, label, lines } of columns) {
  lessons.push({
    slug, title, titleTranslation: label, hskLevel: level, level: mapHskLevelToStoryLevel(level),
    type: "journal", summary: lines[0][2], excerpt: lines[0][0], sections: lines.map(asSection),
  });
}

for (const episode of episodes) {
  const sections = readingEdition(episode);
  lessons.push({
    slug: episode.slug, title: episode.title, titleTranslation: episode.label,
    type: "dialogue", hskLevel: episode.level, level: mapHskLevelToStoryLevel(episode.level),
    summary: episode.summary, excerpt: sections[0].hanzi, sections,
  });
}

export const seedStories: SeedStory[] = lessons.map((lesson) => ({
  ...lesson,
  hanziText: lesson.sections.map((s) => s.hanzi).join("\n"),
  pinyinText: lesson.sections.map((s) => s.pinyin).join("\n"),
  englishTranslation: lesson.sections.map((s) => s.english).join("\n\n"),
}));
