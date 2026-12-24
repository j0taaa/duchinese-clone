import type { HskLevel } from "@/lib/stories";
import type { Line } from "@/shared/conversations";

// Short interludes can reuse a character or expression without retelling a plot.
type Column = { slug: string; level: HskLevel; title: string; label: string; motif: string; tone: string; lines: Line[] };

export const columns: Column[] = [
  {
    slug: "wood-and-woods", level: "1", title: "木，林，森", label: "Spot the tree", motif: "characters", tone: "mint",
    lines: [
      ["看这个字：木。再看这个字：林。", "Kàn zhè ge zì: mù. Zài kàn zhè ge zì: lín.", "Look at 木, wood. Now look at 林, a grove."],
      ["“林”里有两个“木”。“森”里有几个？", "Lín lǐ yǒu liǎng ge mù. Sēn lǐ yǒu jǐ ge?", "There are two 木 in 林. How many in 森?"],
      ["三个！我喜欢在森林里走。", "Sān ge! Wǒ xǐ huan zài sēn lín lǐ zǒu.", "Three! I love walking in the forest (森林)."],
    ],
  },
  {
    slug: "family-notices", level: "2", title: "家庭群", label: "Family group chat", motif: "rumor", tone: "ice",
    lines: [
      ["妈妈说：“今天晚上，大家早点回家。”", "Mā ma shuō: Jīn tiān wǎn shang, dà jiā zǎo diǎn huí jiā.", "Mom writes, “Everyone come home early tonight.”"],
      ["姐姐问：“谁要结婚了？”爸爸问：“谁要来？”", "Jiě jie wèn: Shéi yào jié hūn le? Bà ba wèn: Shéi yào lái?", "My sister asks, “Who’s getting married?” Dad asks, “Who’s coming?”"],
      ["妈妈说：“没人来。我忘了带钥匙。”", "Mā ma shuō: Méi rén lái. Wǒ wàng le dài yào shi.", "Mom says, “Nobody. I forgot my keys.”"],
    ],
  },
  {
    slug: "half-price", level: "3", title: "打几折？", label: "Shopping in Chinese", motif: "language", tone: "sun",
    lines: [
      ["一件衣服一百元。今天打八折，要付多少钱？", "Yí jiàn yī fu yì bǎi yuán. Jīn tiān dǎ bā zhé, yào fù duō shao qián?", "A shirt costs 100 yuan. Today the sign says 打八折. How much do you pay?"],
      ["不是二十元，是八十元。八折就是付原来价格的百分之八十。", "Bú shì èr shí yuán, shì bā shí yuán. Bā zhé jiù shì fù yuán lái jià gé de bǎi fēn zhī bā shí.", "Not 20 yuan, but 80. 八折 means you pay 80 percent of the original price."],
      ["朋友说：“等打五折的时候再来吧。”", "Péng you shuō: Děng dǎ wǔ zhé de shí hou zài lái ba.", "My friend says, “Come back when it’s half price.”"],
    ],
  },
  {
    slug: "neighbour-note", level: "4", title: "楼下的纸条", label: "A note from downstairs", motif: "complaint", tone: "mint",
    lines: [
      ["楼上的朋友，您每天晚上练习唱歌，我们全家都听得很清楚。", "Lóu shang de péng you, nín měi tiān wǎn shang liàn xí chàng gē, wǒ men quán jiā dōu tīng de hěn qīng chu.", "Dear upstairs neighbor, my whole family can hear your singing practice every night."],
      ["我们只想提一个小小的要求。", "Wǒ men zhǐ xiǎng tí yí ge xiǎo xiǎo de yāo qiú.", "We have just one small request."],
      ["请您把最后一句唱完。孩子每天都要等到故事结束才肯睡觉。", "Qǐng nín bǎ zuì hòu yí jù chàng wán. Hái zi měi tiān dōu yào děng dào gù shi jié shù cái kěn shuì jiào.", "Please finish that last line. Our child won’t sleep until the story is over."],
    ],
  },
  {
    slug: "second-hand-clock", level: "5", title: "二手闹钟", label: "Classified ad", motif: "advert", tone: "indigo",
    lines: [
      ["出售二手闹钟一个，外形普通，声音极大，保证能叫醒整栋楼的人。", "Chū shòu èr shǒu nào zhōng yí ge, wài xíng pǔ tōng, shēng yīn jí dà, bǎo zhèng néng jiào xǐng zhěng dòng lóu de rén.", "Used alarm clock for sale. Ordinary looks, extraordinary volume. Guaranteed to wake the whole building."],
      ["买家问：“既然效果这么好，为什么还要卖掉？”", "Mǎi jiā wèn: Jì rán xiào guǒ zhè me hǎo, wèi shén me hái yào mài diào?", "A buyer asks, “If it works so well, why sell it?”"],
      ["卖家回答：“我是楼长。这是我们开会决定的。”", "Mài jiā huí dá: Wǒ shì lóu zhǎng. Zhè shì wǒ men kāi huì jué dìng de.", "The seller replies, “I represent the residents. We held a meeting.”"],
    ],
  },
  {
    slug: "future-complaint", level: "6", title: "给未来的投诉信", label: "A formal complaint", motif: "complaint", tone: "berry",
    lines: [
      ["尊敬的未来的我，鉴于你总是把任务推给我，我决定正式提出抗议。", "Zūn jìng de wèi lái de wǒ, jiàn yú nǐ zǒng shì bǎ rèn wu tuī gěi wǒ, wǒ jué dìng zhèng shì tí chū kàng yì.", "Dear future self, since you keep passing your work to me, I wish to lodge a formal protest."],
      ["写到这里，我忽然意识到，应该收到这封信的其实是昨天的我。", "Xiě dào zhè lǐ, wǒ hū rán yì shí dào, yīng gāi shōu dào zhè fēng xìn de qí shí shì zuó tiān de wǒ.", "At this point it dawns on me that yesterday’s self is the intended recipient."],
      ["至于如何把信寄往过去，这个难题就留给明天的我吧。", "Zhì yú rú hé bǎ xìn jì wǎng guò qù, zhè ge nán tí jiù liú gěi míng tiān de wǒ ba.", "As for how to deliver a letter into the past, I’ll leave that problem to tomorrow’s self."],
    ],
  },
];
