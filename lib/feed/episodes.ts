// Each round is a shared passage followed by two (reply, consequence) pairs.
// The published reading edition follows the first route. The other path stays
// addressable for vocabulary and progress, without spoiling it in the library.
import { conversations, type Line } from "@/shared/conversations";
import { hskLevelValues, type HskLevel, type StorySection } from "@/lib/stories";

export type Round = [Line, Line, Line, Line, Line];
export type Episode = {
  slug: string;
  title: string;
  label: string;
  summary: string;
  level: HskLevel;
  format: "chat" | "letter" | "mystery" | "dialogue";
  motif: string;
  tone: string;
  rounds: Round[];
  // A final callback to the very first decision, independent of the last one.
  ending?: [Line, Line];
};

const serials: Episode[] = [
  {
    slug: "breakfast-hotline", level: "1", title: "小白来电", label: "Xiaobai calling",
    summary: "My dog wants a second breakfast. Someone is helping him.",
    format: "chat", motif: "animal", tone: "lime",
    rounds: [
      [
        ["我是小白。你在哪儿？我还没吃早饭。", "Wǒ shì Xiǎo Bái. Nǐ zài nǎr? Wǒ hái méi chī zǎo fàn.", "It’s Xiaobai. Where are you? I haven’t had breakfast."],
        ["你是我的狗！", "Nǐ shì wǒ de gǒu!", "You’re my dog!"],
        ["对。我是你的狗，不是你的猫。", "Duì. Wǒ shì nǐ de gǒu, bú shì nǐ de māo.", "Yes. I’m your dog, not your cat."],
        ["你吃过了！", "Nǐ chī guo le!", "You already ate!"],
        ["那是八点。现在八点零一分了。", "Nà shì bā diǎn. Xiàn zài bā diǎn líng yī fēn le.", "That was at eight. It’s eight oh one now."],
      ],
      [
        ["我看看手机。小白又问：“你有时间吗？”", "Wǒ kàn kan shǒu jī. Xiǎo Bái yòu wèn: Nǐ yǒu shí jiān ma?", "I check my phone. Xiaobai asks again, “Are you free?”"],
        ["谁在写字？", "Shéi zài xiě zì?", "Who’s writing this?"],
        ["小猫在帮我。她想吃鱼。", "Xiǎo māo zài bāng wǒ. Tā xiǎng chī yú.", "The cat is helping me. She wants fish."],
        ["我现在回家。", "Wǒ xiàn zài huí jiā.", "I’m coming home now."],
        ["好！小猫说，别忘了买鱼。", "Hǎo! Xiǎo māo shuō, bié wàng le mǎi yú.", "Great! The cat says don’t forget the fish."],
      ],
      [
        ["我到家了。桌上有三杯水，三条鱼。", "Wǒ dào jiā le. Zhuō shang yǒu sān bēi shuǐ, sān tiáo yú.", "I get home. There are three glasses of water and three fish on the table."],
        ["谁买的鱼？", "Shéi mǎi de yú?", "Who bought the fish?"],
        ["小猫说：“我买的。用你的钱。”", "Xiǎo māo shuō: Wǒ mǎi de. Yòng nǐ de qián.", "The cat says, “I did. With your money.”"],
        ["为什么有三条？", "Wèi shén me yǒu sān tiáo?", "Why are there three?"],
        ["小白说：“你也要吃早饭啊！”", "Xiǎo Bái shuō: Nǐ yě yào chī zǎo fàn a!", "Xiaobai says, “You need breakfast too!”"],
      ],
      [
        ["小猫坐在我的椅子上。她问：“好吃吗？”", "Xiǎo māo zuò zài wǒ de yǐ zi shang. Tā wèn: Hǎo chī ma?", "The cat sits in my chair. She asks, “Is it good?”"],
        ["很好吃。", "Hěn hǎo chī.", "Delicious."],
        ["她笑了：“明天你做饭。”", "Tā xiào le: Míng tiān nǐ zuò fàn.", "She smiles. “Tomorrow you cook.”"],
        ["我不吃鱼。", "Wǒ bù chī yú.", "I don’t eat fish."],
        ["她吃了我的鱼，说：“我知道。”", "Tā chī le wǒ de yú, shuō: Wǒ zhī dào.", "She eats my fish. “I know.”"],
      ],
    ],
    ending: [
      ["手机又响了。“我是你的猫。你有钱吗？”", "Shǒu jī yòu xiǎng le. Wǒ shì nǐ de māo. Nǐ yǒu qián ma?", "My phone rings again. “I’m your cat. Do you have money?”"],
      ["八点零二分。小白又说：“我饿了。”", "Bā diǎn líng èr fēn. Xiǎo Bái yòu shuō: Wǒ è le.", "Eight oh two. Xiaobai says again, “I’m hungry.”"],
    ],
  },
  {
    slug: "two-blue-bags", level: "2", title: "两个蓝包", label: "The wrong bag",
    summary: "A train, two identical bags, and a birthday surprise.",
    format: "mystery", motif: "exchange", tone: "mint",
    rounds: [
      [
        ["火车开了。我打开包。里面有一双红色的小鞋。", "Huǒ chē kāi le. Wǒ dǎ kāi bāo. Lǐ miàn yǒu yì shuāng hóng sè de xiǎo xié.", "The train leaves. I open my bag. Inside is a tiny pair of red shoes."],
        ["看看名字。", "Kàn kan míng zi.", "Check the name."],
        ["包上写着“小雨”。我的名字也叫小雨。", "Bāo shang xiě zhe Xiǎo Yǔ. Wǒ de míng zi yě jiào Xiǎo Yǔ.", "The bag says Xiaoyu. That’s my name too."],
        ["问问旁边的人。", "Wèn wen páng biān de rén.", "Ask the person next to me."],
        ["他说刚才有个小女孩也带着蓝包。", "Tā shuō gāng cái yǒu ge xiǎo nǚ hái yě dài zhe lán bāo.", "He just saw a little girl with a blue bag too."],
      ],
      [
        ["一个孩子跑过来，手里拿着我的书。", "Yí ge hái zi pǎo guo lái, shǒu lǐ ná zhe wǒ de shū.", "A child runs over with my book."],
        ["这是你的包吗？", "Zhè shì nǐ de bāo ma?", "Is this your bag?"],
        ["她看了看鞋，摇摇头：“我的脚没这么小。”", "Tā kàn le kan xié, yáo yao tóu: Wǒ de jiǎo méi zhè me xiǎo.", "She looks at the shoes and shakes her head. “My feet aren’t that small.”"],
        ["你喜欢这本书吗？", "Nǐ xǐ huan zhè běn shū ma?", "Do you like this book?"],
        ["她点点头：“我妈妈也有一本。”", "Tā diǎn dian tóu: Wǒ mā ma yě yǒu yì běn.", "She nods. “My mom has one too.”"],
      ],
      [
        ["书里有一张照片。照片上的孩子穿着那双红鞋。", "Shū lǐ yǒu yì zhāng zhào piàn. Zhào piàn shang de hái zi chuān zhe nà shuāng hóng xié.", "There’s a photo in the book. The child in it is wearing those red shoes."],
        ["给妈妈打电话。", "Gěi mā ma dǎ diàn huà.", "Call Mom."],
        ["妈妈笑了：“你终于看见了！”", "Mā ma xiào le: Nǐ zhōng yú kàn jiàn le!", "Mom laughs. “You finally saw it!”"],
        ["看看照片后面。", "Kàn kan zhào piàn hòu miàn.", "Check the back."],
        ["上面有妈妈写的几个字：“小雨，一岁。”", "Shàng miàn yǒu mā ma xiě de jǐ ge zì: Xiǎo Yǔ, yí suì.", "Mom wrote a few words there. “Xiaoyu, age one.”"],
      ],
      [
        ["今天我二十岁了。妈妈把我第一双鞋放进了包里。", "Jīn tiān wǒ èr shí suì le. Mā ma bǎ wǒ dì yī shuāng xié fàng jìn le bāo lǐ.", "I turn twenty today. Mom put my very first shoes in my bag."],
        ["谢谢你把书送回来。", "Xiè xie nǐ bǎ shū sòng huí lai.", "Thanks for bringing my book back."],
        ["女孩说：“你上车的时候，书掉了。”", "Nǚ hái shuō: Nǐ shàng chē de shí hou, shū diào le.", "The girl says, “You dropped it getting on the train.”"],
        ["我们一起看书吧。", "Wǒ men yì qǐ kàn shū ba.", "Let’s read together."],
        ["她坐下来，给我看她的蓝包。里面全是书。", "Tā zuò xià lai, gěi wǒ kàn tā de lán bāo. Lǐ miàn quán shì shū.", "She sits down and shows me her blue bag. It’s full of books."],
      ],
    ],
  },
  {
    slug: "night-shift-group", level: "3", title: "老板的消息", label: "Your boss · 23:47",
    summary: "A late-night message sounds like the end of your job.",
    format: "chat", motif: "misread", tone: "indigo",
    rounds: [
      [
        ["明天不用来上班了。以后也不用来了。", "Míng tiān bú yòng lái shàng bān le. Yǐ hòu yě bú yòng lái le.", "You don’t need to come in tomorrow. Or ever again."],
        ["我被开除了吗？", "Wǒ bèi kāi chú le ma?", "Am I fired?"],
        ["不是。以后都在家办公，你的猫也可以参加早会。", "Bú shì. Yǐ hòu dōu zài jiā bàn gōng, nǐ de māo yě kě yǐ cān jiā zǎo huì.", "No. We’re all working from home. Your cat can join the morning meeting too."],
        ["太好了！", "Tài hǎo le!", "Finally!"],
        ["别高兴得太早。明早七点，视频会议。", "Bié gāo xìng de tài zǎo. Míng zǎo qī diǎn, shì pín huì yì.", "Don’t celebrate yet. Video meeting at seven tomorrow morning."],
      ],
      [
        ["早上七点，我打开电脑。老板的名字下面出现了一只猫。", "Zǎo shang qī diǎn, wǒ dǎ kāi diàn nǎo. Lǎo bǎn de míng zi xià miàn chū xiàn le yì zhī māo.", "At seven I turn on my computer. A cat appears under my boss’s name."],
        ["老板，听得见吗？", "Lǎo bǎn, tīng de jiàn ma?", "Boss, can you hear me?"],
        ["猫叫了一声。大家马上安静了。", "Māo jiào le yì shēng. Dà jiā mǎ shàng ān jìng le.", "The cat meows once. Everyone falls silent."],
        ["我也去找我的猫。", "Wǒ yě qù zhǎo wǒ de māo.", "I’ll get my cat too."],
        ["两只猫看着对方。我第一次看到老板这么有耐心。", "Liǎng zhī māo kàn zhe duì fāng. Wǒ dì yī cì kàn dào lǎo bǎn zhè me yǒu nài xīn.", "The cats stare at each other. I’ve never seen my boss so patient."],
      ],
      [
        ["老板一直没来。小王给我发消息：“你来开会吧。”", "Lǎo bǎn yì zhí méi lái. Xiǎo Wáng gěi wǒ fā xiāo xi: Nǐ lái kāi huì ba.", "The boss still hasn’t shown up. Wang messages me. “You run the meeting.”"],
        ["大家有什么问题？", "Dà jiā yǒu shén me wèn tí?", "Any questions?"],
        ["十个人一起问：“能不能晚一点开会？”", "Shí ge rén yì qǐ wèn: Néng bu néng wǎn yì diǎn kāi huì?", "Ten people ask at once, “Could we meet a little later?”"],
        ["今天就开一分钟。", "Jīn tiān jiù kāi yì fēn zhōng.", "One minute today."],
        ["小王说：“还剩十秒。快做决定！”", "Xiǎo Wáng shuō: Hái shèng shí miǎo. Kuài zuò jué dìng!", "Wang says, “Ten seconds left. Decide quickly!”"],
      ],
      [
        ["我问大家：“明天几点？”猫的脚正好放在电脑上。", "Wǒ wèn dà jiā: Míng tiān jǐ diǎn? Māo de jiǎo zhèng hǎo fàng zài diàn nǎo shang.", "I ask, “What time tomorrow?” The cat’s paw rests on the computer."],
        ["九点吧。", "Jiǔ diǎn ba.", "How about nine?"],
        ["屏幕上出现了九个九。大家都说同意。", "Píng mù shang chū xiàn le jiǔ ge jiǔ. Dà jiā dōu shuō tóng yì.", "Nine nines appear on screen. Everyone agrees."],
        ["明天不开会。", "Míng tiān bù kāi huì.", "No meeting tomorrow."],
        ["猫一下就关掉了会议。没人反对。", "Māo yí xià jiù guān diào le huì yì. Méi rén fǎn duì.", "The cat ends the call in a single stroke. Nobody objects."],
      ],
      [
        ["中午，老板终于打来电话：“听说今天的会开得很好？”", "Zhōng wǔ, lǎo bǎn zhōng yú dǎ lái diàn huà: Tīng shuō jīn tiān de huì kāi de hěn hǎo?", "At noon the boss finally calls. “I hear today’s meeting went well?”"],
        ["是猫开的。", "Shì māo kāi de.", "The cat ran it."],
        ["老板想了想：“那就给它加一条鱼。”", "Lǎo bǎn xiǎng le xiǎng: Nà jiù gěi tā jiā yì tiáo yú.", "My boss thinks for a moment. “Give it an extra fish, then.”"],
        ["我可以每天开。", "Wǒ kě yǐ měi tiān kāi.", "I could run it every day."],
        ["老板说：“好，明天早上六点见。”", "Lǎo bǎn shuō: Hǎo, míng tiān zǎo shang liù diǎn jiàn.", "“Great,” says my boss. “See you at six tomorrow.”"],
      ],
    ],
    ending: [
      ["小王问我：“现在是谁怕被开除？”", "Xiǎo Wáng wèn wǒ: Xiàn zài shì shéi pà bèi kāi chú?", "Wang asks me, “Who’s afraid of getting fired now?”"],
      ["我又看了一遍昨天的“太好了”，把它删了。", "Wǒ yòu kàn le yí biàn zuó tiān de tài hǎo le, bǎ tā shān le.", "I read yesterday’s “Finally!” one more time and delete it."],
    ],
  },
  {
    slug: "room-for-one", level: "4", title: "最后一个房间", label: "One room left",
    summary: "Two strangers have the same booking in a storm. Only one has the right date.",
    format: "dialogue", motif: "negotiation", tone: "berry",
    rounds: [
      [
        ["暴雨中，我赶到旅馆。前台说：“最后一间房，您和这位先生都订了。”", "Bào yǔ zhōng, wǒ gǎn dào lǚ guǎn. Qián tái shuō: Zuì hòu yì jiān fáng, nín hé zhè wèi xiān sheng dōu dìng le.", "I reach the inn in a storm. “You and this gentleman both booked our last room.”"],
        ["先看谁付了钱。", "Xiān kàn shéi fù le qián.", "Who paid first?"],
        ["我付了全款，他却拿出了两张收据。", "Wǒ fù le quán kuǎn, tā què ná chū le liǎng zhāng shōu jù.", "I paid in full. He produces two receipts."],
        ["附近还有别的旅馆吗？", "Fù jìn hái yǒu bié de lǚ guǎn ma?", "Any other inns nearby?"],
        ["前台摇头：“最近的一家在河对面，桥已经关了。”", "Qián tái yáo tóu: Zuì jìn de yì jiā zài hé duì miàn, qiáo yǐ jīng guān le.", "The clerk shakes her head. “The nearest is across the river. The bridge is closed.”"],
      ],
      [
        ["那位先生说：“我要的不是床，是窗户。”他指着河边的一座塔。", "Nà wèi xiān sheng shuō: Wǒ yào de bú shì chuáng, shì chuāng hu. Tā zhǐ zhe hé biān de yí zuò tǎ.", "“I need the window, not the bed.” He points to a tower by the river."],
        ["您想拍照？", "Nín xiǎng pāi zhào?", "Taking pictures?"],
        ["他打开旧相机，里面没有电池。", "Tā dǎ kāi jiù xiàng jī, lǐ miàn méi yǒu diàn chí.", "He opens his old camera. There’s no battery inside."],
        ["塔里有什么？", "Tǎ lǐ yǒu shén me?", "What’s in the tower?"],
        ["“我女儿的工作室。今天是她第一次办画展。”", "Wǒ nǚ ér de gōng zuò shì. Jīn tiān shì tā dì yī cì bàn huà zhǎn.", "“My daughter’s studio. Tonight is her first exhibition.”"],
      ],
      [
        ["女儿不肯见他。他们上次见面时，他说画画没有前途。", "Nǚ ér bù kěn jiàn tā. Tā men shàng cì jiàn miàn shí, tā shuō huà huà méi yǒu qián tú.", "His daughter won’t see him. Last time they met he said painting had no future."],
        ["一起去窗边吧。", "Yì qǐ qù chuāng biān ba.", "Let’s go to the window."],
        ["他擦掉玻璃上的水。塔上的灯一盏一盏地亮了。", "Tā cā diào bō li shang de shuǐ. Tǎ shang de dēng yì zhǎn yì zhǎn de liàng le.", "He wipes the glass. Lights come on in the tower, one by one."],
        ["您给她写封信吧。", "Nín gěi tā xiě fēng xìn ba.", "Write her a letter."],
        ["他在收据上写了三个字，又把纸翻了过去。", "Tā zài shōu jù shang xiě le sān ge zì, yòu bǎ zhǐ fān le guò qu.", "He writes three characters on the receipt and turns it over."],
      ],
      [
        ["前台突然笑了：“先生，您订的是明年今天。”他也笑了。", "Qián tái tū rán xiào le: Xiān sheng, nín dìng de shì míng nián jīn tiān. Tā yě xiào le.", "The clerk suddenly laughs. “Sir, your booking is for this day next year.” He laughs too."],
        ["那明年见。", "Nà míng nián jiàn.", "See you next year."],
        ["一年后，我收到一张请帖。画展的名字叫《父亲的窗户》。", "Yì nián hòu, wǒ shōu dào yì zhāng qǐng tiě. Huà zhǎn de míng zi jiào Fù qīn de chuāng hu.", "A year later I receive an invitation. The show is called Father’s Window."],
        ["今晚也留下吧。", "Jīn wǎn yě liú xià ba.", "Stay tonight too."],
        ["我们坐在窗前。天快亮时，他终于发出了那句“对不起”。", "Wǒ men zuò zài chuāng qián. Tiān kuài liàng shí, tā zhōng yú fā chū le nà jù duì bu qǐ.", "We sit by the window. Just before dawn he finally sends the words “I’m sorry.”"],
      ],
    ],
  },
  {
    slug: "borrowed-silence", level: "5", title: "出售安静", label: "Silence for sale",
    summary: "A neighbor is selling silence by the hour. You track down her first customer.",
    format: "letter", motif: "bargain", tone: "ice",
    rounds: [
      [
        ["楼道里贴了张广告：“出售安静，每小时十元。无效退款。”落款是楼上的钢琴老师。", "Lóu dào lǐ tiē le zhāng guǎng gào: Chū shòu ān jìng, měi xiǎo shí shí yuán. Wú xiào tuì kuǎn. Luò kuǎn shì lóu shang de gāng qín lǎo shī.", "A hallway notice offers silence at ten yuan per hour, money back guaranteed. It’s signed by the piano teacher upstairs."],
        ["先买一小时。", "Xiān mǎi yì xiǎo shí.", "Buy an hour."],
        ["她收了钱，递给我一把钥匙。", "Tā shōu le qián, dì gěi wǒ yì bǎ yào shi.", "She takes the money and hands me a key."],
        ["您不弹琴不就行了？", "Nín bù tán qín bú jiù xíng le?", "Couldn’t you just stop playing?"],
        ["她笑着说：“我已经三年没弹过了。”", "Tā xiào zhe shuō: Wǒ yǐ jīng sān nián méi tán guo le.", "She smiles. “I haven’t played in three years.”"],
      ],
      [
        ["她领我走进地下室。墙上挂着一排耳机，桌上放着一本厚厚的登记册。", "Tā lǐng wǒ zǒu jìn dì xià shì. Qiáng shang guà zhe yì pái ěr jī, zhuō shang fàng zhe yì běn hòu hòu de dēng jì cè.", "She leads me into the basement. Headphones hang on the wall beside a thick register."],
        ["戴上耳机。", "Dài shang ěr jī.", "Put on the headphones."],
        ["耳机里传来熟悉的声音，像是有人在拖椅子。", "Ěr jī lǐ chuán lái shú xī de shēng yīn, xiàng shì yǒu rén zài tuō yǐ zi.", "I hear a familiar sound, like someone dragging a chair."],
        ["翻到第一页。", "Fān dào dì yī yè.", "Open the register."],
        ["第一位顾客住在我家楼下，要求每天晚上十点以后保持安静。", "Dì yī wèi gù kè zhù zài wǒ jiā lóu xià, yāo qiú měi tiān wǎn shang shí diǎn yǐ hòu bǎo chí ān jìng.", "The first customer lives below me. He requested silence after ten every night."],
      ],
      [
        ["老师指着天花板：“你每晚十一点都在做什么？”我想起了自己的健身计划。", "Lǎo shī zhǐ zhe tiān huā bǎn: Nǐ měi wǎn shí yī diǎn dōu zài zuò shén me? Wǒ xiǎng qǐ le zì jǐ de jiàn shēn jì huà.", "“What do you do at eleven every night?” she asks, pointing up. I remember my exercise routine."],
        ["我只跳十分钟。", "Wǒ zhǐ tiào shí fēn zhōng.", "I only jump for ten minutes."],
        ["“对，剩下五十分钟是你搬家具的时间。”", "Duì, shèng xià wǔ shí fēn zhōng shì nǐ bān jiā jù de shí jiān.", "“Right. You spend the other fifty moving furniture.”"],
        ["我以后去公园跳。", "Wǒ yǐ hòu qù gōng yuán tiào.", "I’ll exercise in the park."],
        ["她马上给楼下的邻居打电话：“解决了。”", "Tā mǎ shàng gěi lóu xià de lín jū dǎ diàn huà: Jiě jué le.", "She immediately calls my downstairs neighbor. “Problem solved.”"],
      ],
      [
        ["原来邻居花了十元，请她想办法让我安静一小时。她问我要不要也做一笔生意。", "Yuán lái lín jū huā le shí yuán, qǐng tā xiǎng bàn fǎ ràng wǒ ān jìng yì xiǎo shí. Tā wèn wǒ yào bu yào yě zuò yì bǐ shēng yi.", "My neighbor paid her ten yuan to keep me quiet for an hour. She asks if I’d like to make a deal too."],
        ["我想买个好觉。", "Wǒ xiǎng mǎi ge hǎo jiào.", "I want a good night’s sleep."],
        ["她收走了我的手机，第二天早上才还给我。", "Tā shōu zǒu le wǒ de shǒu jī, dì èr tiān zǎo shang cái huán gěi wǒ.", "She takes my phone and only returns it the next morning."],
        ["我可以帮忙搬家。", "Wǒ kě yǐ bāng máng bān jiā.", "I could help people move."],
        ["第二天，广告下面多了一行字：“另有搬家服务，只限白天。”", "Dì èr tiān, guǎng gào xià miàn duō le yì háng zì: Lìng yǒu bān jiā fú wù, zhǐ xiàn bái tiān.", "A new line appears on the notice. “Moving services also available. Daytime only.”"],
      ],
    ],
  },
  {
    slug: "museum-of-lies", level: "6", title: "谎言博物馆", label: "Museum of lies",
    summary: "You curate a museum of lies. A visitor claims that your most famous exhibit is true.",
    format: "mystery", motif: "ethics", tone: "sun",
    rounds: [
      [
        ["闭馆前，一位老人坚持要撤下镇馆之宝。那是一封家书，只有四个字：“一切都好。”", "Bì guǎn qián, yí wèi lǎo rén jiān chí yào chè xià zhèn guǎn zhī bǎo. Nà shì yì fēng jiā shū, zhǐ yǒu sì ge zì: Yí qiè dōu hǎo.", "Before closing, an elderly visitor demands we remove our prized exhibit. A letter home with only four characters. “All is well.”"],
        ["请您说明理由。", "Qǐng nín shuō míng lǐ yóu.", "Please explain."],
        ["“这里是谎言博物馆，可这句话是真的。”", "Zhè lǐ shì huǎng yán bó wù guǎn, kě zhè jù huà shì zhēn de.", "“This is a museum of lies. But that sentence is true.”"],
        ["您认识写信的人？", "Nín rèn shi xiě xìn de rén?", "Did you know the writer?"],
        ["“我不仅认识他，还替他寄出了这封信。”", "Wǒ bù jǐn rèn shi tā, hái tì tā jì chū le zhè fēng xìn.", "“I did. I even mailed that letter for him.”"],
      ],
      [
        ["档案显示，写信人当天刚刚破产。捐赠者是他的女儿，她亲手写下了展品说明。", "Dàng àn xiǎn shì, xiě xìn rén dāng tiān gāng gāng pò chǎn. Juān zèng zhě shì tā de nǚ ér, tā qīn shǒu xiě xià le zhǎn pǐn shuō míng.", "Records say the writer had just gone bankrupt. His daughter donated the letter and wrote the caption herself."],
        ["给女儿打电话。", "Gěi nǚ ér dǎ diàn huà.", "Call his daughter."],
        ["她沉默了一会儿：“信封背面还有字吗？”", "Tā chén mò le yí huìr: Xìn fēng bèi miàn hái yǒu zì ma?", "After a silence she asks, “Is there anything on the back of the envelope?”"],
        ["取出原件核对。", "Qǔ chū yuán jiàn hé duì.", "Check the original."],
        ["灯光下，信封背面隐约透出一行铅笔字。", "Dēng guāng xià, xìn fēng bèi miàn yǐn yuē tòu chū yì háng qiān bǐ zì.", "A faint line in pencil shows through on the back of the envelope."],
      ],
      [
        ["背面写着：“手术顺利，母女平安。”原来那天也是女儿出生的日子。", "Bèi miàn xiě zhe: Shǒu shù shùn lì, mǔ nǚ píng ān. Yuán lái nà tiān yě shì nǚ ér chū shēng de rì zi.", "It reads, “Operation successful. Mother and baby safe.” His daughter was born that very day."],
        ["我同意撤展。", "Wǒ tóng yì chè zhǎn.", "I’ll take it down."],
        ["老人却拦住我：“等等，我还没说完。”", "Lǎo rén què lán zhù wǒ: Děng deng, wǒ hái méi shuō wán.", "But the visitor stops me. “Wait. I’m not finished.”"],
        ["谁写的这行字？", "Shéi xiě de zhè háng zì?", "Who wrote that line?"],
        ["老人从口袋里掏出一支磨得极短的铅笔。", "Lǎo rén cóng kǒu dài lǐ tāo chū yì zhī mó de jí duǎn de qiān bǐ.", "The visitor produces a pencil worn down to a stub."],
      ],
      [
        ["“是我补写的。她父亲让我保密，可我不忍心让她一辈子误会他。”", "Shì wǒ bǔ xiě de. Tā fù qīn ràng wǒ bǎo mì, kě wǒ bù rěn xīn ràng tā yí bèi zi wù huì tā.", "“I added it. Her father asked me to keep it secret. I couldn’t let her spend her life misunderstanding him.”"],
        ["把两面都展出来。", "Bǎ liǎng miàn dōu zhǎn chū lai.", "Exhibit both sides."],
        ["我把信封夹在两块玻璃之间。第二天，参观者第一次绕到了展柜背后。", "Wǒ bǎ xìn fēng jiā zài liǎng kuài bō li zhī jiān. Dì èr tiān, cān guān zhě dì yī cì rào dào le zhǎn guì bèi hòu.", "I place it between two panes of glass. The next day, for the first time, visitors walk behind the case."],
        ["让女儿自己决定。", "Ràng nǚ ér zì jǐ jué dìng.", "Let his daughter decide."],
        ["她取回家书，留下了原来的说明。那成了馆里唯一没有展品的展柜。", "Tā qǔ huí jiā shū, liú xià le yuán lái de shuō míng. Nà chéng le guǎn lǐ wéi yī méi yǒu zhǎn pǐn de zhǎn guì.", "She takes the letter home, leaving the old caption. It becomes the museum’s only empty case."],
      ],
    ],
  },
];

const titles: Record<HskLevel, string[]> = {
  "1": ["门口", "晚上的电话", "两杯水"], "2": ["最后一班车", "生日蛋糕"],
  "3": ["雨夜", "面熟"], "4": ["空电影院", "新工作"],
  "5": ["秘密", "消失的照片"], "6": ["保密采访", "拍卖会"],
};

const shorts = hskLevelValues.flatMap((level) => conversations[level].map((chat, index): Episode => ({
  level, slug: "reply-" + level + "-" + index, title: titles[level][index], label: chat.scene,
  format: index ? "dialogue" : "chat", tone: ["berry", "ice", "sun"][index],
  motif: ["invitation", "misread", "preference"][index],
  summary: chat.prompt[2],
  rounds: [[chat.prompt, ...chat.options[0], ...chat.options[1]]],
})));

export const episodes = [...serials, ...shorts];
export const bySlug = new Map(episodes.map(episode => [episode.slug, episode]));

export function asSection([hanzi, pinyin, english]: Line): StorySection {
  return { hanzi, pinyin, english };
}

export function readingEdition(episode: Episode) {
  const lines = episode.rounds.flatMap(([prompt, reply, result]) => [prompt, reply, result]);
  if (episode.ending) lines.push(episode.ending[0]);
  return lines.map(asSection);
}

export function otherRoute(episode: Episode) {
  const lines = episode.rounds.flatMap(([, , , reply, result]) => [reply, result]);
  if (episode.ending) lines.push(episode.ending[1]);
  return lines.map(asSection);
}

export function readingSections(story: { isSeeded: boolean; slug: string }, sections: StorySection[]) {
  const episode = story.isSeeded && bySlug.get(story.slug);
  return episode ? [...sections, ...otherRoute(episode)] : sections;
}
