// Each round is a shared passage followed by two (reply, consequence) pairs.
// The published reading edition follows the first route. The other path stays
// addressable for vocabulary and progress, without spoiling it in the library.
import { conversations, type Line } from "@/shared/conversations";
import { type HskLevel, type StorySection } from "@/lib/stories";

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
        ["我刚出门，手机就响了。家里只有我的狗和猫。谁给我发消息？“我是小白。你在哪儿？我还没吃早饭。”", "Wǒ gāng chū mén, shǒu jī jiù xiǎng le. Jiā lǐ zhǐ yǒu wǒ de gǒu hé māo. Shéi gěi wǒ fā xiāo xi? Wǒ shì xiǎo bái. Nǐ zài nǎr? Wǒ hái méi chī zǎo fàn.", "My phone rings as I leave. Only my dog and cat are home. Who’s texting me? “It’s Xiaobai. Where are you? I haven’t had breakfast.”"],
        ["你是我的狗！", "Nǐ shì wǒ de gǒu!", "You’re my dog!"],
        ["对。我是你的狗，不是你的猫。", "Duì. Wǒ shì nǐ de gǒu, bú shì nǐ de māo.", "Yes. I’m your dog, not your cat."],
        ["你吃过了！", "Nǐ chī guo le!", "You already ate!"],
        ["那是八点。现在八点零一分了。", "Nà shì bā diǎn. Xiàn zài bā diǎn líng yī fēn le.", "That was at eight. It’s eight oh one now."],
      ],
      [
        ["我给小白打电话。电话里没有人说话，只有一声“喵”。手机上又来了几个字：“你有时间吗？”", "Wǒ gěi xiǎo bái dǎ diàn huà. Diàn huà lǐ méi yǒu rén shuō huà, zhǐ yǒu yì shēng miāo. Shǒu jī shàng yòu lái le jǐ gè zì: Nǐ yǒu shí jiān ma?", "I call Xiaobai. All I hear is a meow. Another message comes in. “Are you free?”"],
        ["谁在写字？", "Shéi zài xiě zì?", "Who’s writing this?"],
        ["小猫在帮我。她想吃鱼。", "Xiǎo māo zài bāng wǒ. Tā xiǎng chī yú.", "The cat is helping me. She wants fish."],
        ["我现在回家。", "Wǒ xiàn zài huí jiā.", "I’m coming home now."],
        ["好！小猫说，别忘了买鱼。", "Hǎo! Xiǎo māo shuō, bié wàng le mǎi yú.", "Great! The cat says don’t forget the fish."],
      ],
      [
        ["我走回家，门开着。桌上有三杯水，三条鱼，还有一张小纸条。上面写着：“请坐。今天你不用做饭。”", "Wǒ zǒu huí jiā, mén kāi zhe. Zhuō shàng yǒu sān bēi shuǐ, sān tiáo yú, hái yǒu yì zhāng xiǎo zhǐ tiáo. Shàng miàn xiě zhe: Qǐng zuò. Jīn tiān nǐ bú yòng zuò fàn.", "I walk home. The door is open. Beside three glasses of water and three fish, a note says, “Sit down. You don’t have to cook today.”"],
        ["谁买的鱼？", "Shéi mǎi de yú?", "Who bought the fish?"],
        ["小猫说：“我买的。用你的钱。”", "Xiǎo māo shuō: Wǒ mǎi de. Yòng nǐ de qián.", "The cat says, “I did. With your money.”"],
        ["为什么有三条？", "Wèi shén me yǒu sān tiáo?", "Why are there three?"],
        ["小白说：“你也要吃早饭啊！”", "Xiǎo Bái shuō: Nǐ yě yào chī zǎo fàn a!", "Xiaobai says, “You need breakfast too!”"],
      ],
      [
        ["小猫坐在我的椅子上。小白把最大的一条鱼给了我。他们都不吃，只看着我。小猫问：“好吃吗？”", "Xiǎo māo zuò zài wǒ de yǐ zi shàng. Xiǎo bái bǎ zuì dà de yì tiáo yú gěi le wǒ. Tā men dōu bù chī, zhǐ kàn zhe wǒ. Xiǎo māo wèn: Hǎo chī ma?", "The cat sits in my chair. Xiaobai gives me the biggest fish. Neither of them eats. They just watch me. “Is it good?” asks the cat."],
        ["很好吃。", "Hěn hǎo chī.", "Delicious."],
        ["她笑了：“明天你做饭。”", "Tā xiào le: Míng tiān nǐ zuò fàn.", "She smiles. “Tomorrow you cook.”"],
        ["我不吃鱼。", "Wǒ bù chī yú.", "I don’t eat fish."],
        ["她吃了我的鱼，说：“我知道。”", "Tā chī le wǒ de yú, shuō: Wǒ zhī dào.", "She eats my fish. “I know.”"],
      ],
      [
        ["我想喝水。杯子下面有一张照片。照片上有一个小孩子、一只小狗和一只小猫。小孩子穿着我的衣服。", "Wǒ xiǎng hē shuǐ. Bēi zi xià miàn yǒu yì zhāng zhào piàn. Zhào piàn shàng yǒu yí gè xiǎo hái zi, yì zhī xiǎo gǒu hé yì zhī xiǎo māo. Xiǎo hái zi chuān zhe wǒ de yī fu.", "I reach for my water. Under the glass is a photo of a little kid, a puppy and a kitten. The kid is wearing my clothes."],
        ["这是我吗？", "Zhè shì wǒ ma?", "Is that me?"],
        ["小白说：“是啊。那时候你比我还小。”", "Xiǎo bái shuō: Shì a. Nà shí hou nǐ bǐ wǒ hái xiǎo.", "“Yes,” says Xiaobai. “You were even smaller than me.”"],
        ["这是谁的照片？", "Zhè shì shéi de zhào piàn?", "Whose photo is this?"],
        ["小猫说：“我的。你看，那是我第一次来你家。”", "Xiǎo māo shuō: Wǒ de. Nǐ kàn, nà shì wǒ dì yī cì lái nǐ jiā.", "“Mine,” says the cat. “That was my first day here.”"],
      ],
      [
        ["照片上的日期是十年前的今天。我想起来了。那天，妈妈带他们回家。我给他们做了第一顿早饭。", "Zhào piàn shàng de rì qī shì shí nián qián de jīn tiān. Wǒ xiǎng qǐ lái le. Nà tiān, mā ma dài tā men huí jiā. Wǒ gěi tā men zuò le dì yī dùn zǎo fàn.", "The photo is dated ten years ago today. Now I remember. That day, Mom brought them home. I made them their first breakfast."],
        ["那天吃了什么？", "Nà tiān chī le shén me?", "What did we eat?"],
        ["小白说：“三条鱼。你吃了两条。”", "Xiǎo bái shuō: Sān tiáo yú. Nǐ chī le liǎng tiáo.", "“Three fish,” says Xiaobai. “You ate two.”"],
        ["你们还记得？", "Nǐ men hái jì de?", "You still remember?"],
        ["小猫说：“记得。你坐在地上，我们坐在椅子上。”", "Xiǎo māo shuō: Jì de. Nǐ zuò zài dì shàng, wǒ men zuò zài yǐ zi shàng.", "“Yes,” says the cat. “You sat on the floor. We got the chairs.”"],
      ],
      [
        ["小白把手机放在桌子上。妈妈在手机里笑着说：“今天的早饭怎么样？”我看看小白，又看看小猫。", "Xiǎo bái bǎ shǒu jī fàng zài zhuō zi shàng. Mā ma zài shǒu jī lǐ xiào zhe shuō: Jīn tiān de zǎo fàn zěn me yàng? Wǒ kàn kàn xiǎo bái, yòu kàn kàn xiǎo māo.", "Xiaobai puts the phone on the table. Mom is smiling on the screen. “How was breakfast?” I look from the dog to the cat."],
        ["是你教他们的吗？", "Shì nǐ jiāo tā men de ma?", "Did you teach them?"],
        ["妈妈说：“我只教了他们怎么打电话。”", "Mā ma shuō: Wǒ zhǐ jiāo le tā men zěn me dǎ diàn huà.", "“I only taught them how to make a call.”"],
        ["你也来吃吧！", "Nǐ yě lái chī ba!", "Come eat with us!"],
        ["门外有人说：“好啊！”妈妈已经到了。", "Mén wài yǒu rén shuō: Hǎo a! Mā ma yǐ jīng dào le.", "“Sure!” says a voice outside. Mom’s already here."],
      ],
      [
        ["我们又拍了一张照片。这次我坐在中间，小白和小猫一边一个。晚上，我问他们：“明天早饭谁做？”", "Wǒ men yòu pāi le yì zhāng zhào piàn. Zhè cì wǒ zuò zài zhōng jiān, xiǎo bái hé xiǎo māo yì biān yí gè. Wǎn shang, wǒ wèn tā men: Míng tiān zǎo fàn shéi zuò?", "We take another photo. This time I sit in the middle, with one on each side. That evening I ask, “Who’s making breakfast tomorrow?”"],
        ["明天我来做。", "Míng tiān wǒ lái zuò.", "I’ll cook tomorrow."],
        ["小白马上问：“明天几点起床？”我说：“八点。”", "Xiǎo bái mǎ shàng wèn: Míng tiān jǐ diǎn qǐ chuáng? Wǒ shuō: Bā diǎn.", "Xiaobai immediately asks when we’re getting up. “Eight,” I say."],
        ["明天出去吃吧。", "Míng tiān chū qù chī ba.", "Let’s eat out."],
        ["小猫在我的手机上找到了一家卖鱼的店。", "Xiǎo māo zài wǒ de shǒu jī shàng zhǎo dào le yì jiā mài yú de diàn.", "The cat finds a fish shop on my phone."],
      ],
    ],
    ending: [
      ["第二天早上，手机又响了。“我是你的猫。你有钱吗？”", "Dì èr tiān zǎo shang, shǒu jī yòu xiǎng le. Wǒ shì nǐ de māo. Nǐ yǒu qián ma?", "The next morning my phone rings again. “I’m your cat. Do you have money?”"],
      ["第二天早上八点零二分。小白吃完早饭，又说：“我饿了。”", "Dì èr tiān zǎo shang bā diǎn líng èr fēn. Xiǎo bái chī wán zǎo fàn, yòu shuō: Wǒ è le.", "Eight oh two the next morning. Xiaobai finishes breakfast and says again, “I’m hungry.”"],
    ],
  },
  {
    slug: "two-blue-bags", level: "2", title: "两个蓝包", label: "The wrong bag",
    summary: "A train, two identical bags, and a birthday surprise.",
    format: "mystery", motif: "exchange", tone: "mint",
    rounds: [
      [
        ["火车开了。我想拿书，打开蓝包一看，里面有一双红色的小鞋。我的书不见了。我是不是拿错了别人的包？", "Huǒ chē kāi le. Wǒ xiǎng ná shū, dǎ kāi lán bāo yí kàn, lǐ miàn yǒu yì shuāng hóng sè de xiǎo xié. Wǒ de shū bú jiàn le. Wǒ shì bu shì ná cuò le bié rén de bāo?", "The train pulls away. I reach into my blue bag for my book and find tiny red shoes. The book is gone. Did I take the wrong bag?"],
        ["看看名字。", "Kàn kan míng zi.", "Check the name."],
        ["包上写着“小雨”。我的名字也叫小雨。", "Bāo shang xiě zhe Xiǎo Yǔ. Wǒ de míng zi yě jiào Xiǎo Yǔ.", "The bag says Xiaoyu. That’s my name too."],
        ["问问旁边的人。", "Wèn wen páng biān de rén.", "Ask the person next to me."],
        ["他说刚才有个小女孩也带着蓝包。", "Tā shuō gāng cái yǒu ge xiǎo nǚ hái yě dài zhe lán bāo.", "He just saw a little girl with a blue bag too."],
      ],
      [
        ["我正想去找列车员，一个孩子跑过来，手里拿着我的书。她也有一个蓝包，跟我的一样。她看看我，又看看鞋。", "Wǒ zhèng xiǎng qù zhǎo liè chē yuán, yí gè hái zi pǎo guò lái, shǒu lǐ ná zhe wǒ de shū. Tā yě yǒu yí gè lán bāo, gēn wǒ de yí yàng. Tā kàn kàn wǒ, yòu kàn kàn xié.", "I’m about to look for the conductor when a child runs up with my book. Her blue bag is just like mine. She looks at me, then at the shoes."],
        ["这是你的包吗？", "Zhè shì nǐ de bāo ma?", "Is this your bag?"],
        ["她看了看鞋，摇摇头：“我的脚没这么小。”", "Tā kàn le kan xié, yáo yao tóu: Wǒ de jiǎo méi zhè me xiǎo.", "She looks at the shoes and shakes her head. “My feet aren’t that small.”"],
        ["你喜欢这本书吗？", "Nǐ xǐ huan zhè běn shū ma?", "Do you like this book?"],
        ["她点点头：“我妈妈也有一本。”", "Tā diǎn dian tóu: Wǒ mā ma yě yǒu yì běn.", "She nods. “My mom has one too.”"],
      ],
      [
        ["女孩把书还给我。一张照片从书里掉了出来。照片上的孩子穿着那双红鞋，站在一个很小的火车站前面。", "Nǚ hái bǎ shū huán gěi wǒ. Yì zhāng zhào piàn cóng shū lǐ diào le chū lái. Zhào piàn shàng de hái zi chuān zhe nà shuāng hóng xié, zhàn zài yí gè hěn xiǎo de huǒ chē zhàn qián miàn.", "The girl returns my book. A photo falls out. The child in it is wearing those red shoes and standing outside a tiny train station."],
        ["给妈妈打电话。", "Gěi mā ma dǎ diàn huà.", "Call Mom."],
        ["妈妈笑了：“你终于看见了！”", "Mā ma xiào le: Nǐ zhōng yú kàn jiàn le!", "Mom laughs. “You finally saw it!”"],
        ["看看照片后面。", "Kàn kan zhào piàn hòu miàn.", "Check the back."],
        ["上面有妈妈写的几个字：“小雨，一岁。”", "Shàng miàn yǒu mā ma xiě de jǐ ge zì: Xiǎo Yǔ, yí suì.", "Mom wrote a few words there. “Xiaoyu, age one.”"],
      ],
      [
        ["今天我二十岁了。原来妈妈把我第一双鞋放进了包里。我没有拿错包，可是我的书怎么会在这个女孩手里呢？", "Jīn tiān wǒ èr shí suì le. Yuán lái mā ma bǎ wǒ dì yī shuāng xié fàng jìn le bāo lǐ. Wǒ méi yǒu ná cuò bāo, kě shì wǒ de shū zěn me huì zài zhè ge nǚ hái shǒu lǐ ne?", "I turn twenty today. Mom packed my very first shoes. So I have the right bag. How did this girl get my book?"],
        ["谢谢你把书送回来。", "Xiè xie nǐ bǎ shū sòng huí lai.", "Thanks for bringing my book back."],
        ["女孩说：“你上车的时候，书掉了。”", "Nǚ hái shuō: Nǐ shàng chē de shí hou, shū diào le.", "The girl says, “You dropped it getting on the train.”"],
        ["我们一起看书吧。", "Wǒ men yì qǐ kàn shū ba.", "Let’s read together."],
        ["她坐下来，给我看她的蓝包。里面全是书。", "Tā zuò xià lai, gěi wǒ kàn tā de lán bāo. Lǐ miàn quán shì shū.", "She sits down and shows me her blue bag. It’s full of books."],
      ],
      [
        ["女孩指着照片问：“你也去过我们家吗？”我以为她说的是照片里的小房子。她摇摇头，指了指火车站。", "Nǚ hái zhǐ zhe zhào piàn wèn: Nǐ yě qù guò wǒ men jiā ma? Wǒ yǐ wéi tā shuō de shì zhào piàn lǐ de xiǎo fáng zi. Tā yáo yáo tóu, zhǐ le zhǐ huǒ chē zhàn.", "“Have you been to our home too?” the girl asks, pointing at the photo. I think she means the little house. She shakes her head and points at the station."],
        ["你住在车站里？", "Nǐ zhù zài chē zhàn lǐ?", "You live in the station?"],
        ["“我爸爸在那儿工作。我们住在楼上。”", "Wǒ bà ba zài nàr gōng zuò. Wǒ men zhù zài lóu shàng.", "“Dad works there. We live upstairs.”"],
        ["这是哪个车站？", "Zhè shì nǎ gè chē zhàn?", "Which station is it?"],
        ["她把脸贴在窗上：“下一站。还有五分钟。”", "Tā bǎ liǎn tiē zài chuāng shàng: Xià yí zhàn. Hái yǒu wǔ fēn zhōng.", "She presses her face to the window. “The next stop. Five minutes.”"],
      ],
      [
        ["我给妈妈发了照片。她说：“那天你不会走路。火车来了，你突然自己走了三步。有人帮我们拍了这张照片。”", "Wǒ gěi mā ma fā le zhào piàn. Tā shuō: Nà tiān nǐ bú huì zǒu lù. Huǒ chē lái le, nǐ tū rán zì jǐ zǒu le sān bù. Yǒu rén bāng wǒ men pāi le zhè zhāng zhào piàn.", "I send Mom the picture. “You couldn’t walk yet. When the train came, you suddenly took three steps on your own. Someone took that picture for us.”"],
        ["是谁拍的？", "Shì shéi pāi de?", "Who took it?"],
        ["“一个穿蓝衣服的人。他说他每天都在这里等火车。”", "Yí gè chuān lán yī fu de rén. Tā shuō tā měi tiān dōu zài zhè lǐ děng huǒ chē.", "“A man in blue. He said he waited for the train here every day.”"],
        ["为什么只有我一个人？", "Wèi shén me zhǐ yǒu wǒ yí gè rén?", "Why am I alone in it?"],
        ["“我就在照片外面，等你走过来。”", "Wǒ jiù zài zhào piàn wài miàn, děng nǐ zǒu guò lái.", "“I was just outside the picture, waiting for you to walk to me.”"],
      ],
      [
        ["车慢慢停下了。一个穿蓝衣服的人站在窗外。女孩大声叫他：“爸爸！快来看！她就是你照片里的小孩子！”", "Chē màn màn tíng xià le. Yí gè chuān lán yī fu de rén zhàn zài chuāng wài. Nǚ hái dà shēng jiào tā: Bà ba! Kuài lái kàn! Tā jiù shì nǐ zhào piàn lǐ de xiǎo hái zi!", "The train slows to a stop. A man in blue stands outside. “Dad!” the girl calls. “Look! It’s the kid in your photo!”"],
        ["给他看红鞋。", "Gěi tā kàn hóng xié.", "Show him the shoes."],
        ["他马上笑了，伸出三个手指：“三步，对不对？”", "Tā mǎ shàng xiào le, shēn chū sān gè shǒu zhǐ: Sān bù, duì bu duì?", "He grins and holds up three fingers. “Three steps, right?”"],
        ["问他还拍了什么。", "Wèn tā hái pāi le shén me.", "Ask what else he photographed."],
        ["他从口袋里拿出手机：“还有一张，你妈妈没见过。”", "Tā cóng kǒu dài lǐ ná chū shǒu jī: Hái yǒu yì zhāng, nǐ mā ma méi jiàn guò.", "He takes out his phone. “There’s one your mom hasn’t seen.”"],
      ],
      [
        ["女孩的爸爸给我看了第二张照片。这一次，照片里没有我。妈妈坐在地上，张开两只手，笑得像个小孩子。", "Nǚ hái de bà ba gěi wǒ kàn le dì èr zhāng zhào piàn. Zhè yí cì, zhào piàn lǐ méi yǒu wǒ. Mā ma zuò zài dì shàng, zhāng kāi liǎng zhī shǒu, xiào de xiàng gè xiǎo hái zi.", "Her dad shows me the second photo. I’m nowhere in it. Mom is sitting on the ground with her arms open, laughing like a little kid."],
        ["把这张发给妈妈。", "Bǎ zhè zhāng fā gěi mā ma.", "Send it to Mom."],
        ["妈妈很快回了四个字：“再走三步。”我抬头一看，她就在车门口。", "Mā ma hěn kuài huí le sì gè zì: Zài zǒu sān bù. Wǒ tái tóu yí kàn, tā jiù zài chē mén kǒu.", "Mom replies, “Three more steps.” I look up. There she is in the doorway."],
        ["请他再拍一张。", "Qǐng tā zài pāi yì zhāng.", "Ask him to take another."],
        ["他叫我往后看。妈妈张开两只手，站在我身后三步远的地方。", "Tā jiào wǒ wǎng hòu kàn. Mā ma zhāng kāi liǎng zhī shǒu, zhàn zài wǒ shēn hòu sān bù yuǎn de dì fang.", "He tells me to turn around. Mom stands three steps behind me, arms wide open."],
      ],
    ],
  },
  {
    slug: "night-shift-group", level: "3", title: "老板的消息", label: "Your boss · 23:47",
    summary: "A late-night message sounds like the end of your job.",
    format: "chat", motif: "misread", tone: "indigo",
    rounds: [
      [
        ["晚上十一点四十七分，老板在群里发了两句话：“明天不用来上班了。以后也不用来了。”群里有十二个人，只有我还没睡。", "Wǎn shang shí yī diǎn sì shí qī fēn, lǎo bǎn zài qún lǐ fā le liǎng jù huà: Míng tiān bú yòng lái shàng bān le. Yǐ hòu yě bú yòng lái le. Qún lǐ yǒu shí èr gè rén, zhǐ yǒu wǒ hái méi shuì.", "At 11:47 p.m. my boss posts two sentences in the group chat. “You don’t need to come in tomorrow. Or ever again.” Of the twelve people in the group, I’m the only one still awake."],
        ["我被开除了吗？", "Wǒ bèi kāi chú le ma?", "Am I fired?"],
        ["不是。以后都在家办公，你的猫也可以参加早会。", "Bú shì. Yǐ hòu dōu zài jiā bàn gōng, nǐ de māo yě kě yǐ cān jiā zǎo huì.", "No. We’re all working from home. Your cat can join the morning meeting too."],
        ["太好了！", "Tài hǎo le!", "Finally!"],
        ["别高兴得太早。明早七点，视频会议。", "Bié gāo xìng de tài zǎo. Míng zǎo qī diǎn, shì pín huì yì.", "Don’t celebrate yet. Video meeting at seven tomorrow morning."],
      ],
      [
        ["早上七点，我打开电脑，准备开第一次网上早会。大家都到了，老板的名字下面却出现了一只猫。它坐得很直，好像在等我说话。", "Zǎo shang qī diǎn, wǒ dǎ kāi diàn nǎo, zhǔn bèi kāi dì yī cì wǎng shàng zǎo huì. Dà jiā dōu dào le, lǎo bǎn de míng zì xià miàn què chū xiàn le yì zhī māo. Tā zuò de hěn zhí, hǎo xiàng zài děng wǒ shuō huà.", "At seven I log in for our first online meeting. Everyone is there, but under my boss’s name sits a cat. It’s sitting up straight, as if it expects me to speak."],
        ["老板，听得见吗？", "Lǎo bǎn, tīng de jiàn ma?", "Boss, can you hear me?"],
        ["猫叫了一声。大家马上安静了。", "Māo jiào le yì shēng. Dà jiā mǎ shàng ān jìng le.", "The cat meows once. Everyone falls silent."],
        ["我也去找我的猫。", "Wǒ yě qù zhǎo wǒ de māo.", "I’ll get my cat too."],
        ["两只猫看着对方。我第一次看到老板这么有耐心。", "Liǎng zhī māo kàn zhe duì fāng. Wǒ dì yī cì kàn dào lǎo bǎn zhè me yǒu nài xīn.", "The cats stare at each other. I’ve never seen my boss so patient."],
      ],
      [
        ["五分钟过去了，老板一直没来。小王给我发消息：“你来开会吧。昨天晚上，只有你敢回老板的消息。”", "Wǔ fēn zhōng guò qù le, lǎo bǎn yì zhí méi lái. Xiǎo wáng gěi wǒ fā xiāo xi: Nǐ lái kāi huì ba. Zuó tiān wǎn shang, zhǐ yǒu nǐ gǎn huí lǎo bǎn de xiāo xi.", "Five minutes go by. Still no boss. Wang sends me a message. “You run the meeting. You were the only one brave enough to reply last night.”"],
        ["大家有什么问题？", "Dà jiā yǒu shén me wèn tí?", "Any questions?"],
        ["十个人一起问：“能不能晚一点开会？”", "Shí ge rén yì qǐ wèn: Néng bu néng wǎn yì diǎn kāi huì?", "Ten people ask at once, “Could we meet a little later?”"],
        ["今天就开一分钟。", "Jīn tiān jiù kāi yì fēn zhōng.", "One minute today."],
        ["小王说：“还剩十秒。快做决定！”", "Xiǎo Wáng shuō: Hái shèng shí miǎo. Kuài zuò jué dìng!", "Wang says, “Ten seconds left. Decide quickly!”"],
      ],
      [
        ["我问大家：“明天几点？”没人先开口。屏幕上，那只猫站了起来，一只脚正好放在电脑上。小王说：“让它选吧。”", "Wǒ wèn dà jiā: Míng tiān jǐ diǎn? Méi rén xiān kāi kǒu. Píng mù shàng, nà zhī māo zhàn le qǐ lái, yì zhī jiǎo zhèng hǎo fàng zài diàn nǎo shàng. Xiǎo wáng shuō: Ràng tā xuǎn ba.", "“What time tomorrow?” I ask. Nobody volunteers. On screen the cat gets up and puts a paw on the keyboard. “Let it choose,” Wang suggests."],
        ["九点吧。", "Jiǔ diǎn ba.", "How about nine?"],
        ["屏幕上出现了九个九。大家都说同意。", "Píng mù shang chū xiàn le jiǔ ge jiǔ. Dà jiā dōu shuō tóng yì.", "Nine nines appear on screen. Everyone agrees."],
        ["明天不开会。", "Míng tiān bù kāi huì.", "No meeting tomorrow."],
        ["猫一下就关掉了会议。没人反对。", "Māo yí xià jiù guān diào le huì yì. Méi rén fǎn duì.", "The cat ends the call in a single stroke. Nobody objects."],
      ],
      [
        ["中午，老板终于打来电话：“听说今天的会开得很好？”他还没说完，我就听见电话那边有人在学猫叫。", "Zhōng wǔ, lǎo bǎn zhōng yú dǎ lái diàn huà: Tīng shuō jīn tiān de huì kāi de hěn hǎo? Tā hái méi shuō wán, wǒ jiù tīng jiàn diàn huà nà biān yǒu rén zài xué māo jiào.", "At noon my boss finally calls. “I hear today’s meeting went well?” Before he can finish, I hear someone imitating a cat in the background."],
        ["是猫开的。", "Shì māo kāi de.", "The cat ran it."],
        ["老板想了想：“那就给它加一条鱼。”", "Lǎo bǎn xiǎng le xiǎng: Nà jiù gěi tā jiā yì tiáo yú.", "My boss thinks for a moment. “Give it an extra fish, then.”"],
        ["我可以每天开。", "Wǒ kě yǐ měi tiān kāi.", "I could run it every day."],
        ["老板说：“好，明天早上六点见。”", "Lǎo bǎn shuō: Hǎo, míng tiān zǎo shang liù diǎn jiàn.", "“Great,” says my boss. “See you at six tomorrow.”"],
      ],
      [
        ["“先别挂。”老板说，“我在医院，今天没办法参加早会。可是谁把会议的照片发给了我们最大的客人？”", "Xiān bié guà. Lǎo bǎn shuō, wǒ zài yī yuàn, jīn tiān méi bàn fǎ cān jiā zǎo huì. Kě shì shéi bǎ huì yì de zhào piàn fā gěi le wǒ men zuì dà de kè rén?", "“Don’t hang up,” says my boss. “I’m at the hospital. I couldn’t join the call. Who sent a photo of the meeting to our biggest client?”"],
        ["您身体怎么样？", "Nín shēn tǐ zěn me yàng?", "Are you all right?"],
        ["“我没事。我女儿昨天晚上生了个孩子。我当外公了！”", "Wǒ méi shì. Wǒ nǚ ér zuó tiān wǎn shang shēng le gè hái zi. Wǒ dāng wài gōng le!", "“I’m fine. My daughter had a baby last night. I’m a grandfather!”"],
        ["客人说什么了？", "Kè rén shuō shén me le?", "What did the client say?"],
        ["“他说下午要见今天开会的那位经理，还问它爱吃什么。”", "Tā shuō xià wǔ yào jiàn jīn tiān kāi huì de nà wèi jīng lǐ, hái wèn tā ài chī shén me.", "“He wants to meet this morning’s manager this afternoon. He asked what it likes to eat.”"],
      ],
      [
        ["小王说照片是他发的。上个月客人让我们给一家新开的宠物店做广告，我们写了十个计划，他一个也没选。", "Xiǎo wáng shuō zhào piàn shì tā fā de. Shàng gè yuè kè rén ràng wǒ men gěi yì jiā xīn kāi de chǒng wù diàn zuò guǎng gào, wǒ men xiě le shí gè jì huà, tā yí gè yě méi xuǎn.", "Wang admits sending the picture. Last month the client asked us to advertise a new pet shop. We wrote ten proposals. He turned down every one."],
        ["就用这张照片吧。", "Jiù yòng zhè zhāng zhào piàn ba.", "Let’s use this photo."],
        ["小王把照片放大。猫的身后，有一个穿睡衣的老板。", "Xiǎo wáng bǎ zhào piàn fàng dà. Māo de shēn hòu, yǒu yí gè chuān shuì yī de lǎo bǎn.", "Wang zooms in. Behind the cat stands our boss in pajamas."],
        ["我们再拍一次。", "Wǒ men zài pāi yí cì.", "Let’s take another one."],
        ["我们等了半个小时。猫只给我们看了它的背。", "Wǒ men děng le bàn gè xiǎo shí. Māo zhǐ gěi wǒ men kàn le tā de bèi.", "We wait half an hour. The cat shows us only its back."],
      ],
      [
        ["下午三点，客人带着一只狗参加了会议。狗看见猫，猫看见狗。我们终于知道，为什么客人一定要见这位经理。", "Xià wǔ sān diǎn, kè rén dài zhe yì zhī gǒu cān jiā le huì yì. Gǒu kàn jiàn māo, māo kàn jiàn gǒu. Wǒ men zhōng yú zhī dao, wèi shén me kè rén yí dìng yào jiàn zhè wèi jīng lǐ.", "At three the client joins us with a dog. The dog sees the cat. The cat sees the dog. At last we understand why he insisted on meeting this manager."],
        ["快把声音关了！", "Kuài bǎ shēng yīn guān le!", "Mute the call!"],
        ["一分钟后，客人笑了：“这是我开过的最安静的会。”", "Yì fēn zhōng hòu, kè rén xiào le: Zhè shì wǒ kāi guò de zuì ān jìng de huì.", "A minute later he laughs. “That’s the quietest meeting I’ve ever been to.”"],
        ["快把这一段拍下来！", "Kuài bǎ zhè yí duàn pāi xià lái!", "Quick, record this!"],
        ["狗和猫一起打了个大大的哈欠。大家都笑了。", "Gǒu hé māo yì qǐ dǎ le gè dà dà de hā qian. Dà jiā dōu xiào le.", "The dog and the cat let out a huge yawn together. Everyone laughs."],
      ],
      [
        ["客人选了我们的广告，条件是每星期都要拍一次。晚上十一点四十七分，老板又发来消息：“明天你不用来了。”", "Kè rén xuǎn le wǒ men de guǎng gào, tiáo jiàn shì měi xīng qī dōu yào pāi yí cì. Wǎn shang shí yì diǎn sì shí qī fēn, lǎo bǎn yòu fā lái xiāo xi: Míng tiān nǐ bú yòng lái le.", "The client picks our ad on one condition. We have to shoot one every week. At 11:47 p.m. my boss texts again. “You don’t need to come in tomorrow.”"],
        ["这次谁来？", "Zhè cì shéi lái?", "Who’s coming this time?"],
        ["“你把猫送来就行。记得带上它的饭。”", "Nǐ bǎ māo sòng lái jiù xíng. Jì de dài shàng tā de fàn.", "“Just send the cat. Remember to pack its lunch.”"],
        ["我已经睡了。", "Wǒ yǐ jīng shuì le.", "I’m already asleep."],
        ["老板回了一张照片。那只猫正趴在他的电脑上。", "Lǎo bǎn huí le yì zhāng zhào piàn. Nà zhī māo zhèng pā zài tā de diàn nǎo shàng.", "My boss replies with a photo. The cat is sprawled across his computer."],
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
        ["我冒着暴雨赶到旅馆，鞋子里全是水。前台把两张订单放在一起，低声说：“最后一间房，您和这位先生都订了。”", "Wǒ mào zhe bào yǔ gǎn dào lǚ guǎn, xié zǐ lǐ quán shì shuǐ. Qián tái bǎ liǎng zhāng dìng dān fàng zài yì qǐ, dī shēng shuō: Zuì hòu yì jiān fáng, nín hé zhè wèi xiān shēng dōu dìng le.", "I reach the inn in a downpour, my shoes full of water. The clerk lays two reservations side by side. “You and this gentleman both booked our last room.”"],
        ["先看谁付了钱。", "Xiān kàn shéi fù le qián.", "Who paid first?"],
        ["我付了全款，他却拿出了两张收据。", "Wǒ fù le quán kuǎn, tā què ná chū le liǎng zhāng shōu jù.", "I paid in full. He produces two receipts."],
        ["附近还有别的旅馆吗？", "Fù jìn hái yǒu bié de lǚ guǎn ma?", "Any other inns nearby?"],
        ["前台摇头：“最近的一家在河对面，桥已经关了。”", "Qián tái yáo tóu: Zuì jìn de yì jiā zài hé duì miàn, qiáo yǐ jīng guān le.", "The clerk shakes her head. “The nearest is across the river. The bridge is closed.”"],
      ],
      [
        ["那位先生把行李往我这边推了推，给我让出一把椅子。“我要的不是床，是窗户。”他指着河边的一座塔。", "Nà wèi xiān shēng bǎ xíng li wǎng wǒ zhè biān tuī le tuī, gěi wǒ ràng chū yì bǎ yǐ zǐ. Wǒ yào de bú shì chuáng, shì chuāng hù. Tā zhǐ zhe hé biān de yí zuò tǎ.", "The man moves his luggage so I can sit. “I don’t need the bed. I need the window.” He points to a tower by the river."],
        ["您想拍照？", "Nín xiǎng pāi zhào?", "Taking pictures?"],
        ["他打开旧相机，里面没有电池。", "Tā dǎ kāi jiù xiàng jī, lǐ miàn méi yǒu diàn chí.", "He opens his old camera. There’s no battery inside."],
        ["塔里有什么？", "Tǎ lǐ yǒu shén me?", "What’s in the tower?"],
        ["“我女儿的工作室。今天是她第一次办画展。”", "Wǒ nǚ ér de gōng zuò shì. Jīn tiān shì tā dì yī cì bàn huà zhǎn.", "“My daughter’s studio. Tonight is her first exhibition.”"],
      ],
      [
        ["塔里正在办一场画展。画家是他的女儿，她已经两年不肯见他了。他们最后一次吃饭时，他说画画没有前途。", "Tǎ lǐ zhèng zài bàn yì chǎng huà zhǎn. Huà jiā shì tā de nǚ ér, tā yǐ jīng liǎng nián bù kěn jiàn tā le. Tā men zuì hòu yí cì chī fàn shí, tā shuō huà huà méi yǒu qián tú.", "There’s an exhibition in the tower. The artist is his daughter. She hasn’t agreed to see him for two years. Over their last meal he told her there was no future in painting."],
        ["一起去窗边吧。", "Yì qǐ qù chuāng biān ba.", "Let’s go to the window."],
        ["他擦掉玻璃上的水。塔上的灯一盏一盏地亮了。", "Tā cā diào bō li shang de shuǐ. Tǎ shang de dēng yì zhǎn yì zhǎn de liàng le.", "He wipes the glass. Lights come on in the tower, one by one."],
        ["您给她写封信吧。", "Nín gěi tā xiě fēng xìn ba.", "Write her a letter."],
        ["他在收据上写了三个字，又把纸翻了过去。", "Tā zài shōu jù shang xiě le sān ge zì, yòu bǎ zhǐ fān le guò qu.", "He writes three characters on the receipt and turns it over."],
      ],
      [
        ["前台借给我们一把钥匙，让我们先上楼看看。窗户对着塔，玻璃上贴着一张小纸条：“晚上八点，请不要拉上窗帘。”", "Qián tái jiè gěi wǒ men yì bǎ yào shi, ràng wǒ men xiān shàng lóu kàn kàn. Chuāng hù duì zhe tǎ, bō lí shàng tiē zhe yì zhāng xiǎo zhǐ tiáo: Wǎn shang bā diǎn, qǐng bú yào lā shàng chuāng lián.", "The clerk lends us a key to look upstairs. The window faces the tower. A note on the glass reads, “At eight tonight, please leave the curtains open.”"],
        ["谁贴的纸条？", "Shéi tiē de zhǐ tiáo?", "Who put that up?"],
        ["前台说，下午有个年轻女人来过，手上还沾着蓝色的颜料。", "Qián tái shuō, xià wǔ yǒu gè nián qīng nǚ rén lái guò, shǒu shàng hái zhān zhe lán sè de yán liào.", "The clerk says a young woman came by that afternoon with blue paint all over her hands."],
        ["现在几点了？", "Xiàn zài jǐ diǎn le?", "What time is it?"],
        ["他看了三次表才回答：“还有两分钟。”", "Tā kàn le sān cì biǎo cái huí dá: Hái yǒu liǎng fēn zhōng.", "He checks his watch three times before answering. “Two minutes to go.”"],
      ],
      [
        ["八点整，塔上的灯全灭了。接着，一幅画出现在对面的白墙上。画里有张小饭桌，桌边坐着一个看报纸的男人。", "Bā diǎn zhěng, tǎ shàng de dēng quán miè le. Jiē zhe, yì fú huà chū xiàn zài duì miàn de bái qiáng shàng. Huà lǐ yǒu zhāng xiǎo fàn zhuō, zhuō biān zuò zhe yí gè kàn bào zhǐ de nán rén.", "At eight sharp the tower goes dark. A painting appears on the white wall opposite us. A man sits at a little dining table reading the paper."],
        ["那是您吗？", "Nà shì nín ma?", "Is that you?"],
        ["他点点头：“我每天都坐在那里，等她放学。”", "Tā diǎn diǎn tóu: Wǒ měi tiān dōu zuò zài nà lǐ, děng tā fàng xué.", "He nods. “I sat there every day waiting for her to get home from school.”"],
        ["报纸拿反了。", "Bào zhǐ ná fǎn le.", "The paper is upside down."],
        ["他笑出声来：“我根本没看报纸。我在看她画我。”", "Tā xiào chū shēng lái: Wǒ gēn běn méi kàn bào zhǐ. Wǒ zài kàn tā huà wǒ.", "He laughs out loud. “I was never reading it. I was watching her draw me.”"],
      ],
      [
        ["画面慢慢变了。报纸被放在桌上，男人站起来，往门口走去。先生把手放在玻璃上：“这一张，我从来没见过。”", "Huà miàn màn màn biàn le. Bào zhǐ bèi fàng zài zhuō shàng, nán rén zhàn qǐ lái, wǎng mén kǒu zǒu qù. Xiān shēng bǎ shǒu fàng zài bō lí shàng: Zhè yì zhāng, wǒ cóng lái méi jiàn guò.", "The image slowly changes. The paper is on the table. The man gets up and walks toward the door. My companion rests his hand on the glass. “I’ve never seen this one.”"],
        ["门外是谁？", "Mén wài shì shéi?", "Who’s outside?"],
        ["“那天她搬走了。我走到门边，没敢追出去。”", "Nà tiān tā bān zǒu le. Wǒ zǒu dào mén biān, méi gǎn zhuī chū qù.", "“She moved out that day. I got to the door but didn’t dare follow her.”"],
        ["您后来去了哪里？", "Nín hòu lái qù le nǎ li?", "Where did you go then?"],
        ["“哪儿也没去。我在门口站到天黑。”", "Nǎr yě méi qù. Wǒ zài mén kǒu zhàn dào tiān hēi.", "“Nowhere. I stood at the door until dark.”"],
      ],
      [
        ["最后一幅画只有一扇亮着灯的窗户。我的手机突然响了，前台问：“楼上的客人能不能把灯关一下，再打开？”", "Zuì hòu yì fú huà zhǐ yǒu yí shàn liàng zhe dēng de chuāng hù. Wǒ de shǒu jī tū rán xiǎng le, qián tái wèn: Lóu shàng de kè rén néng bu néng bǎ dēng guān yí xià, zài dǎ kāi?", "The last painting shows just one lit window. My phone rings. The clerk asks, “Could the guests upstairs switch the light off and on again?”"],
        ["让他自己来。", "Ràng tā zì jǐ lái.", "Let him do it."],
        ["他按下开关。对面那扇画出来的窗户也跟着亮了。", "Tā àn xià kāi guān. Duì miàn nà shàn huà chū lái de chuāng hù yě gēn zhe liàng le.", "He flicks the switch. The painted window across the river lights up too."],
        ["先问问为什么。", "Xiān wèn wèn wèi shén me.", "Ask why first."],
        ["“画家说，最后一笔得请她爸爸来画。”", "Huà jiā shuō, zuì hòu yì bǐ děi qǐng tā bà ba lái huà.", "“The artist says her father has to add the final stroke.”"],
      ],
      [
        ["我们回到楼下，前台终于找到了问题：“先生，您订的是明年今天。”他也笑了，把房间的钥匙交给我。", "Wǒ men huí dào lóu xià, qián tái zhōng yú zhǎo dào le wèn tí: Xiān shēng, nín dìng de shì míng nián jīn tiān. Tā yě xiào le, bǎ fáng jiān de yào shi jiāo gěi wǒ.", "Back downstairs the clerk finally spots the problem. “Sir, your reservation is for this date next year.” The man smiles too and hands me the key."],
        ["那明年见。", "Nà míng nián jiàn.", "See you next year."],
        ["一年后，我收到父女俩一起寄来的请帖。画展的名字叫《父亲的窗户》。", "Yì nián hòu, wǒ shōu dào fù nǚ liǎ yì qǐ jì lái de qǐng tiē. Huà zhǎn de míng zì jiào fù qīn de chuāng hù.", "A year later an invitation arrives from father and daughter. The exhibition is called Father’s Window."],
        ["今晚也留下吧。", "Jīn wǎn yě liú xià ba.", "Stay tonight too."],
        ["我们坐在窗前。他发出一句“对不起”。对面的灯闪了两下，他的手机上多了一个字：“爸。”", "Wǒ men zuò zài chuāng qián. Tā fā chū yí jù duì bù qǐ. Duì miàn de dēng shǎn le liǎng xià, tā de shǒu jī shàng duō le yí gè zì: Bà.", "We sit by the window. He sends “I’m sorry.” A light flashes twice across the river. One word appears on his phone. “Dad.”"],
      ],
    ],
  },
  {
    slug: "borrowed-silence", level: "5", title: "出售安静", label: "Silence for sale",
    summary: "A neighbor is selling silence by the hour. You track down her first customer.",
    format: "letter", motif: "bargain", tone: "ice",
    rounds: [
      [
        ["我连续三个晚上被奇怪的响声吵醒。今天楼道里贴了张广告：“出售安静，每小时十元。无效退款。”落款是楼上的钢琴老师。", "Wǒ lián xù sān gè wǎn shang bèi qí guài de xiǎng shēng chǎo xǐng. Jīn tiān lóu dào lǐ tiē le zhāng guǎng gào: Chū shòu ān jìng, měi xiǎo shí shí yuán. Wú xiào tuì kuǎn. Luò kuǎn shì lóu shàng de gāng qín lǎo shī.", "A strange noise has woken me three nights running. Today there’s a notice in the hall. “Silence for sale. Ten yuan an hour. Money back if it fails.” It’s signed by the piano teacher upstairs."],
        ["先买一小时。", "Xiān mǎi yì xiǎo shí.", "Buy an hour."],
        ["她收了钱，递给我一把钥匙。", "Tā shōu le qián, dì gěi wǒ yì bǎ yào shi.", "She takes the money and hands me a key."],
        ["您不弹琴不就行了？", "Nín bù tán qín bú jiù xíng le?", "Couldn’t you just stop playing?"],
        ["她笑着说：“我已经三年没弹过了。”", "Tā xiào zhe shuō: Wǒ yǐ jīng sān nián méi tán guo le.", "She smiles. “I haven’t played in three years.”"],
      ],
      [
        ["她领我走进地下室。墙上挂着一排耳机，桌上放着一本厚厚的登记册。每一页都画着一张我们这栋楼的平面图。", "Tā lǐng wǒ zǒu jìn dì xià shì. Qiáng shàng guà zhe yì pái ěr jī, zhuō shàng fàng zhe yì běn hòu hòu de dēng jì cè. Měi yí yè dōu huà zhe yì zhāng wǒ men zhè dòng lóu de píng miàn tú.", "She leads me into the basement. Headphones line the wall. A thick register lies open on a table. On every page is a floor plan of our building."],
        ["戴上耳机。", "Dài shang ěr jī.", "Put on the headphones."],
        ["耳机里传来熟悉的声音，像是有人在拖椅子。", "Ěr jī lǐ chuán lái shú xī de shēng yīn, xiàng shì yǒu rén zài tuō yǐ zi.", "I hear a familiar sound, like someone dragging a chair."],
        ["翻到第一页。", "Fān dào dì yī yè.", "Open the register."],
        ["第一位顾客住在我家楼下，要求每天晚上十点以后保持安静。", "Dì yī wèi gù kè zhù zài wǒ jiā lóu xià, yāo qiú měi tiān wǎn shang shí diǎn yǐ hòu bǎo chí ān jìng.", "The first customer lives below me. He requested silence after ten every night."],
      ],
      [
        ["老师指着天花板：“你每晚十一点都在做什么？”我想起了自己的健身计划。为了不影响别人，我还特意买了两块厚地毯。", "Lǎo shī zhǐ zhe tiān huā bǎn: Nǐ měi wǎn shí yī diǎn dōu zài zuò shén me? Wǒ xiǎng qǐ le zì jǐ de jiàn shēn jì huà. Wèi le bù yǐng xiǎng bié rén, wǒ hái tè yì mǎi le liǎng kuài hòu dì tǎn.", "“What do you do every night at eleven?” She points at the ceiling. I remember my workouts. I even bought two thick rugs to avoid bothering anyone."],
        ["我只跳十分钟。", "Wǒ zhǐ tiào shí fēn zhōng.", "I only jump for ten minutes."],
        ["“对，剩下五十分钟是你搬家具的时间。”", "Duì, shèng xià wǔ shí fēn zhōng shì nǐ bān jiā jù de shí jiān.", "“Right. You spend the other fifty moving furniture.”"],
        ["我以后去公园跳。", "Wǒ yǐ hòu qù gōng yuán tiào.", "I’ll exercise in the park."],
        ["她马上给楼下的邻居打电话：“解决了。”", "Tā mǎ shàng gěi lóu xià de lín jū dǎ diàn huà: Jiě jué le.", "She immediately calls my downstairs neighbor. “Problem solved.”"],
      ],
      [
        ["原来楼下的邻居花了十元，请她想办法让我安静一小时。可我半夜听到的响声又是谁发出的？老师把登记册推了过来。", "Yuán lái lóu xià de lín jū huā le shí yuán, qǐng tā xiǎng bàn fǎ ràng wǒ ān jìng yì xiǎo shí. Kě wǒ bàn yè tīng dào de xiǎng shēng yòu shì shéi fā chū de? Lǎo shī bǎ dēng jì cè tuī le guò lái.", "My downstairs neighbor paid her ten yuan for an hour of silence from me. But who’s making the noise I hear at midnight? She slides the register across the table."],
        ["我也要登记。", "Wǒ yě yào dēng jì.", "Put my name down too."],
        ["她翻到最后一页。我的名字已经在上面了，旁边写着“待解决”。", "Tā fān dào zuì hòu yí yè. Wǒ de míng zì yǐ jīng zài shàng miàn le, páng biān xiě zhe dài jiě jué.", "She turns to the last page. My name is already there beside the words “Still unresolved.”"],
        ["我想听听录音。", "Wǒ xiǎng tīng tīng lù yīn.", "I’d like to hear the recording."],
        ["她按下一个按钮。先是三声轻响，接着是一阵很长的叹气声。", "Tā àn xià yí gè àn niǔ. Xiān shì sān shēng qīng xiǎng, jiē zhe shì yí zhèn hěn cháng de tàn qì shēng.", "She presses a button. Three soft knocks, then a very long sigh."],
      ],
      [
        ["午夜十二点，我们一人站在楼梯的一头。那声音准时响了。这次我听清了，像一把很重的椅子在慢慢移动，最后叹了口气。", "Wǔ yè shí èr diǎn, wǒ men yì rén zhàn zài lóu tī de yì tóu. Nà shēng yīn zhǔn shí xiǎng le. Zhè cì wǒ tīng qīng le, xiàng yì bǎ hěn zhòng de yǐ zi zài màn màn yí dòng, zuì hòu tàn le kǒu qì.", "At midnight we stand at opposite ends of the stairs. The noise comes right on time. Now I can hear it clearly. It sounds like a heavy chair slowly moving, then sighing."],
        ["我去楼上找找。", "Wǒ qù lóu shàng zhǎo zhǎo.", "I’ll check upstairs."],
        ["楼上的客厅空空的，地板上只留下四个方形的印子。", "Lóu shàng de kè tīng kōng kōng de, dì bǎn shàng zhǐ liú xià sì gè fāng xíng de yìn zǐ.", "The living room upstairs is empty. Only four square marks remain on the floor."],
        ["我去地下室看看。", "Wǒ qù dì xià shì kàn kàn.", "I’ll check the basement."],
        ["地下室里多了一架钢琴。琴腿下面垫着四本旧杂志。", "Dì xià shì lǐ duō le yí jià gāng qín. Qín tuǐ xià miàn diàn zhe sì běn jiù zá zhì.", "There’s a piano in the basement now. Four old magazines sit under its legs."],
      ],
      [
        ["老师说，她早就把钢琴搬到了地下室。我们正说着，楼道里又传来一声叹息。这次，旁边的电梯门开了。里面一个人也没有。", "Lǎo shī shuō, tā zǎo jiù bǎ gāng qín bān dào le dì xià shì. Wǒ men zhèng shuō zhe, lóu dào lǐ yòu chuán lái yì shēng tàn xī. Zhè cì, páng biān de diàn tī mén kāi le. Lǐ miàn yí gè rén yě méi yǒu.", "She says she moved her piano downstairs long ago. Another sigh comes from the hall. This time the elevator doors open beside us. Nobody’s inside."],
        ["按一下关门键。", "Àn yí xià guān mén jiàn.", "Press the close button."],
        ["门快关上时，电梯又叹了口气。老师赶紧拿出手机录音。", "Mén kuài guān shàng shí, diàn tī yòu tàn le kǒu qì. Lǎo shī gǎn jǐn ná chū shǒu jī lù yīn.", "Just before the doors shut, the elevator sighs again. She grabs her phone to record it."],
        ["看看电梯里面。", "Kàn kàn diàn tī lǐ miàn.", "Look inside."],
        ["门旁边贴着通知：“本周起，每晚零点自动返回一楼。”", "Mén páng biān tiē zhe tōng zhī: Běn zhōu qǐ, měi wǎn líng diǎn zì dòng fǎn huí yī lóu.", "A notice by the doors reads, “Starting this week, the elevator will return to the ground floor at midnight.”"],
      ],
      [
        ["第二天，维修师傅只用了五分钟就修好了电梯。当天晚上，整栋楼安静得出奇。十二点过了十分，我却还睁着眼睛。", "Dì èr tiān, wéi xiū shī fu zhǐ yòng le wǔ fēn zhōng jiù xiū hǎo le diàn tī. Dāng tiān wǎn shang, zhěng dòng lóu ān jìng de chū qí. Shí èr diǎn guò le shí fēn, wǒ què hái zhēng zhe yǎn jīng.", "The next day a technician fixes the elevator in five minutes. That night the building is strangely silent. It’s ten past midnight and I’m still wide awake."],
        ["给老师发条消息。", "Gěi lǎo shī fā tiáo xiāo xi.", "Message the teacher."],
        ["她马上回了我：“你也在等那声叹气吗？”", "Tā mǎ shàng huí le wǒ: Nǐ yě zài děng nà shēng tàn qì ma?", "She replies instantly. “Are you waiting for the sigh too?”"],
        ["打开那段录音。", "Dǎ kāi nà duàn lù yīn.", "Play the recording."],
        ["我刚听到第一声，楼下就有人敲门：“能发给我一份吗？”", "Wǒ gāng tīng dào dì yī shēng, lóu xià jiù yǒu rén qiāo mén: Néng fā gěi wǒ yí fèn ma?", "At the first sound, my downstairs neighbor knocks. “Could you send me a copy?”"],
      ],
      [
        ["第二天，老师问我要不要合伙做一笔生意。她准备把那段录音放到网上，名字都想好了，叫《回到一楼》。", "Dì èr tiān, lǎo shī wèn wǒ yào bu yào hé huǒ zuò yì bǐ shēng yì. Tā zhǔn bèi bǎ nà duàn lù yīn fàng dào wǎng shàng, míng zì dōu xiǎng hǎo le, jiào huí dào yī lóu.", "The next day the teacher offers me a partnership. She wants to put the recording online. She’s even picked a title, Back to the Ground Floor."],
        ["这次卖多少钱？", "Zhè cì mài duō shǎo qián?", "How much this time?"],
        ["“听一晚免费。想让它停下来，还是每小时十元。”", "Tīng yì wǎn miǎn fèi. Xiǎng ràng tā tíng xià lái, hái shì měi xiǎo shí shí yuán.", "“The first night is free. To make it stop, it’s still ten yuan an hour.”"],
        ["我只想睡个好觉。", "Wǒ zhǐ xiǎng shuì gè hǎo jiào.", "I just want a good night’s sleep."],
        ["她把录音设成了我的睡前提醒。现在我每天十点就睡，再也没时间搬椅子了。", "Tā bǎ lù yīn shè chéng le wǒ de shuì qián tí xǐng. Xiàn zài wǒ měi tiān shí diǎn jiù shuì, zài yě méi shí jiān bān yǐ zi le.", "She makes the recording my bedtime reminder. Now I’m asleep by ten. No time to drag chairs around anymore."],
      ],
    ],
  },
  {
    slug: "museum-of-lies", level: "6", title: "谎言博物馆", label: "Museum of lies",
    summary: "You curate a museum of lies. A visitor claims that your most famous exhibit is true.",
    format: "mystery", motif: "ethics", tone: "sun",
    rounds: [
      [
        ["闭馆前，一位老人坚持要撤下镇馆之宝。那是一封只有四个字的家书：“一切都好。”他每天都来，今天却第一次带着律师。", "Bì guǎn qián, yí wèi lǎo rén jiān chí yào chè xià zhèn guǎn zhī bǎo. Nà shì yì fēng zhǐ yǒu sì gè zì de jiā shū: Yí qiè dōu hǎo. Tā měi tiān dōu lái, jīn tiān què dì yī cì dài zhe lǜ shī.", "Just before closing, an old man insists we take down our prized exhibit, a four-word letter home. “All is well.” He visits daily. Today, for the first time, he’s brought a lawyer."],
        ["请您说明理由。", "Qǐng nín shuō míng lǐ yóu.", "Please explain."],
        ["“这里是谎言博物馆，可这句话是真的。”", "Zhè lǐ shì huǎng yán bó wù guǎn, kě zhè jù huà shì zhēn de.", "“This is a museum of lies. But that sentence is true.”"],
        ["您认识写信的人？", "Nín rèn shi xiě xìn de rén?", "Did you know the writer?"],
        ["“我不仅认识他，还替他寄出了这封信。”", "Wǒ bù jǐn rèn shi tā, hái tì tā jì chū le zhè fēng xìn.", "“I did. I even mailed that letter for him.”"],
      ],
      [
        ["档案显示，写信人当天刚刚破产。捐赠者是他的女儿，她亲手写下了展品说明：“这是父亲留给我们最后的谎言。”", "Dàng àn xiǎn shì, xiě xìn rén dāng tiān gāng gāng pò chǎn. Juān zèng zhě shì tā de nǚ ér, tā qīn shǒu xiě xià le zhǎn pǐn shuō míng: Zhè shì fù qīn liú gěi wǒ men zuì hòu de huǎng yán.", "Our records say the writer went bankrupt that very day. His daughter donated the letter and wrote the caption herself. “The last lie my father left us.”"],
        ["给女儿打电话。", "Gěi nǚ ér dǎ diàn huà.", "Call his daughter."],
        ["她沉默了一会儿：“信封背面还有字吗？”", "Tā chén mò le yí huìr: Xìn fēng bèi miàn hái yǒu zì ma?", "After a silence she asks, “Is there anything on the back of the envelope?”"],
        ["取出原件核对。", "Qǔ chū yuán jiàn hé duì.", "Check the original."],
        ["灯光下，信封背面隐约透出一行铅笔字。", "Dēng guāng xià, xìn fēng bèi miàn yǐn yuē tòu chū yì háng qiān bǐ zì.", "A faint line in pencil shows through on the back of the envelope."],
      ],
      [
        ["信封背面写着：“手术顺利，母女平安。”原来那天也是女儿出生的日子。老人盯着那行字，手伸进口袋，又慢慢抽了出来。", "Xìn fēng bèi miàn xiě zhe: Shǒu shù shùn lì, mǔ nǚ píng ān. Yuán lái nà tiān yě shì nǚ ér chū shēng de rì zǐ. Lǎo rén dīng zhe nà háng zì, shǒu shēn jìn kǒu dài, yòu màn màn chōu le chū lái.", "The back reads, “Operation successful. Mother and baby safe.” It was also the day his daughter was born. The old man stares at the words, reaching into his pocket and slowly drawing his hand back out."],
        ["我同意撤展。", "Wǒ tóng yì chè zhǎn.", "I’ll take it down."],
        ["老人却拦住我：“等等，我还没说完。”", "Lǎo rén què lán zhù wǒ: Děng deng, wǒ hái méi shuō wán.", "But the visitor stops me. “Wait. I’m not finished.”"],
        ["谁写的这行字？", "Shéi xiě de zhè háng zì?", "Who wrote that line?"],
        ["老人从口袋里掏出一支磨得极短的铅笔。", "Lǎo rén cóng kǒu dài lǐ tāo chū yì zhī mó de jí duǎn de qiān bǐ.", "The visitor produces a pencil worn down to a stub."],
      ],
      [
        ["“是我补写的。她父亲让我保密，可我不忍心让她一辈子误会他。”律师把两张放大的照片摆在桌上。两张照片里，信封的邮票都贴歪了。", "Shì wǒ bǔ xiě de. Tā fù qīn ràng wǒ bǎo mì, kě wǒ bù rěn xīn ràng tā yí bèi zi wù huì tā. Lǜ shī bǎ liǎng zhāng fàng dà de zhào piàn bǎi zài zhuō shàng. Liǎng zhāng zhào piàn lǐ, xìn fēng de yóu piào dōu tiē wāi le.", "“I added it. Her father asked me to keep it secret, but I couldn’t let her misunderstand him forever.” The lawyer sets down two enlargements. In both, the stamp is crooked."],
        ["先比对笔迹。", "Xiān bǐ duì bǐ jì.", "Compare the handwriting first."],
        ["背面的字和老人的签名笔迹一致，但其中一张照片上的信封背面一片空白。", "Bèi miàn de zì hé lǎo rén de qiān míng bǐ jì yí zhì, dàn qí zhōng yì zhāng zhào piàn shàng de xìn fēng bèi miàn yí piàn kòng bái.", "The handwriting on the back matches the old man’s signature. On the back of one envelope there is nothing at all."],
        ["照片是什么时候拍的？", "Zhào piàn shì shén me shí hou pāi de?", "When were they taken?"],
        ["“第一张拍于捐赠当天，第二张拍于昨天。请看背面。”", "Dì yī zhāng pāi yú juān zèng dāng tiān, dì èr zhāng pāi yú zuó tiān. Qǐng kàn bèi miàn.", "“The first was taken on the day of the donation. The second, yesterday. Look at the back.”"],
      ],
      [
        ["捐赠时，信封上根本没有这行字。老人承认，上周他以修复师的身份打开过展柜。那支铅笔是他从家里带来的。", "Juān zèng shí, xìn fēng shàng gēn běn méi yǒu zhè háng zì. Lǎo rén chéng rèn, shàng zhōu tā yǐ xiū fù shī de shēn fèn dǎ kāi guò zhǎn guì. Nà zhī qiān bǐ shì tā cóng jiā lǐ dài lái de.", "The words weren’t there when the letter was donated. The old man admits he opened the case last week in his capacity as a conservator. He brought the pencil from home."],
        ["您知道这是在篡改原件吗？", "Nín zhī dao zhè shì zài cuàn gǎi yuán jiàn ma?", "Do you realize you’ve altered the original?"],
        ["“知道。所以我今天带来的律师，代表的是博物馆，不是我。”", "Zhī dao. Suǒ yǐ wǒ jīn tiān dài lái de lǜ shī, dài biǎo de shì bó wù guǎn, bú shì wǒ.", "“Yes. That’s why the lawyer I brought today represents the museum, not me.”"],
        ["为什么偏偏是上周？", "Wèi shén me piān piān shì shàng zhōu?", "Why last week of all times?"],
        ["“她上周带儿子来看展。那孩子问，外公是不是从来没说过真话。”", "Tā shàng zhōu dài ér zi lái kàn zhǎn. Nà hái zi wèn, wài gōng shì bu shì cóng lái méi shuō guò zhēn huà.", "“She brought her son last week. He asked if his grandfather had ever told the truth.”"],
      ],
      [
        ["女儿赶到时，手里拿着一本褪了色的日历。她翻到自己出生的那一页，纸上留着一个长方形的印子，大小恰好能放下一只信封。", "Nǚ ér gǎn dào shí, shǒu lǐ ná zhe yì běn tuì le sè de rì lì. Tā fān dào zì jǐ chū shēng de nà yí yè, zhǐ shàng liú zhe yí gè cháng fāng xíng de yìn zǐ, dà xiǎo qià hǎo néng fàng xià yì zhī xìn fēng.", "When the daughter arrives, she’s carrying a faded calendar. On the page for her birthday is a rectangular imprint exactly the size of an envelope."],
        ["是您母亲保存的吗？", "Shì nín mǔ qīn bǎo cún de ma?", "Did your mother keep this?"],
        ["“是。她把父亲寄来的每一封信都夹在收到那天的日历里。”", "Shì. Tā bǎ fù qīn jì lái de měi yì fēng xìn dōu jiá zài shōu dào nà tiān de rì lì lǐ.", "“Yes. She slipped every letter Dad sent into the calendar on the day it arrived.”"],
        ["信当天就到了？", "Xìn dāng tiān jiù dào le?", "The letter arrived that same day?"],
        ["“没错。邮局就在医院对面，送信的人是我舅舅。”她看向老人。", "Méi cuò. Yóu jú jiù zài yī yuàn duì miàn, sòng xìn de rén shì wǒ jiù jiu. Tā kàn xiàng lǎo rén.", "“Yes. The post office was across from the hospital. My uncle delivered it.” She looks at the old man."],
      ],
      [
        ["她称老人一声“舅舅”，随即把日历翻到了下一页。母亲在上面写道：“昨天他问我，孩子生下来以后，我们的日子会不会好起来。”", "Tā chēng lǎo rén yì shēng jiù jiu, suí jí bǎ rì lì fān dào le xià yí yè. Mǔ qīn zài shàng miàn xiě dào: Zuó tiān tā wèn wǒ, hái zi shēng xià lái yǐ hòu, wǒ men de rì zi huì bu huì hǎo qǐ lái.", "She addresses the old man as “Uncle” and turns the page. Her mother wrote, “Yesterday he asked me whether life would get better once the baby was born.”"],
        ["您母亲怎么回答的？", "Nín mǔ qīn zěn me huí dá de?", "How did your mother answer?"],
        ["她指着页脚。那里也写着四个字：“一切都好。”", "Tā zhǐ zhe yè jiǎo. Nà lǐ yě xiě zhe sì gè zì: Yí qiè dōu hǎo.", "She points at the foot of the page. The same four words. “All is well.”"],
        ["您早就知道了？", "Nín zǎo jiù zhī dao le?", "You knew all along?"],
        ["“我从没怀疑过他爱我。我只是不明白，为什么他们连害怕都得瞒着对方。”", "Wǒ cóng méi huái yí guò tā ài wǒ. Wǒ zhǐ shì bù míng bai, wèi shén me tā men lián hài pà dōu děi mán zhe duì fāng.", "“I never doubted he loved me. I just wondered why they even had to hide their fear from each other.”"],
      ],
      [
        ["老人问她，既然如此，为什么还要把信送进谎言博物馆。她说：“因为他们两个人都在说谎。可我不愿意让第三个人替他们说真话。”", "Lǎo rén wèn tā, jì rán rú cǐ, wèi shén me hái yào bǎ xìn sòng jìn huǎng yán bó wù guǎn. Tā shuō: Yīn wèi tā men liǎng gè rén dōu zài shuō huǎng. Kě wǒ bú yuàn yì ràng dì sān gè rén tì tā men shuō zhēn huà.", "Her uncle asks why she gave us the letter. “Because they were both lying. But I don’t want a third person telling the truth on their behalf.”"],
        ["把修改的过程也展出来。", "Bǎ xiū gǎi de guò chéng yě zhǎn chū lái.", "Exhibit the alteration too."],
        ["经她同意，我们把两张照片并排挂起。第二天，参观者第一次在展柜前争论起来，争的是哪一天才算作品完成的日子。", "Jīng tā tóng yì, wǒ men bǎ liǎng zhāng zhào piàn bìng pái guà qǐ. Dì èr tiān, cān guān zhě dì yī cì zài zhǎn guì qián zhēng lùn qǐ lái, zhēng de shì nǎ yì tiān cái suàn zuò pǐn wán chéng de rì zi.", "With her consent we hang the photos side by side. The next day visitors argue over which date marks the completion of the work."],
        ["让女儿自己决定。", "Ràng nǚ ér zì jǐ jué dìng.", "Let his daughter decide."],
        ["她取回家书，留下了原来的说明。那成了馆里唯一没有展品的展柜，也是唯一每天都有人来送信的地方。", "Tā qǔ huí jiā shū, liú xià le yuán lái de shuō míng. Nà chéng le guǎn lǐ wéi yì méi yǒu zhǎn pǐn de zhǎn guì, yě shì wéi yī měi tiān dōu yǒu rén lái sòng xìn de dì fang.", "She takes the letter home but leaves the caption. It becomes our only empty case, and the only one where people deliver letters every day."],
      ],
    ],
  },
];

const titles: Record<HskLevel, string[]> = {
  "1": ["门口", "晚上的电话", "两杯水"], "2": ["最后一班车", "生日蛋糕"],
  "3": ["雨夜", "面熟"], "4": ["空电影院", "新工作"],
  "5": ["秘密", "消失的照片"], "6": ["保密采访", "拍卖会"],
};

function conversation(level: HskLevel, index: number, opening: Line, rest: Round[]): Episode {
  const chat = conversations[level][index];
  return {
    level, slug: "reply-" + level + "-" + index, title: titles[level][index], label: chat.scene,
    format: index ? "dialogue" : "chat", tone: ["berry", "ice", "sun"][index],
    motif: ["invitation", "misread", "preference"][index],
    summary: chat.prompt[2],
    rounds: [[opening, ...chat.options[0], ...chat.options[1]], ...rest],
  };
}

const shorts = [
  conversation("1", 0,
    ["我回家了，门打不开。小猫在门外，弟弟的鞋也在这里。门里有人小声问：“是你吗？”", "Wǒ huí jiā le, mén dǎ bù kāi. Xiǎo māo zài mén wài, dì di de xié yě zài zhè lǐ. Mén lǐ yǒu rén xiǎo shēng wèn: Shì nǐ ma?", "I’m home, but the door won’t open. The cat is outside and my little brother’s shoes are here too. A voice whispers from inside, “Is that you?”"], [
      [
        ["我看看小猫。它也看看我。门开了一点儿，一只小手拿着一杯牛奶。", "Wǒ kàn kàn xiǎo māo. Tā yě kàn kàn wǒ. Mén kāi le yì diǎnr, yì zhī xiǎo shǒu ná zhe yì bēi niú nǎi.", "I look at the cat. It looks back. The door opens a little. A tiny hand holds a glass of milk."],
        ["给我的吗？", "Gěi wǒ de ma?", "Is that for me?"],
        ["“不是。今天你只能喝水。”", "Bú shì. Jīn tiān nǐ zhǐ néng hē shuǐ.", "“No. You can only have water today.”"],
        ["我也要一杯。", "Wǒ yě yào yì bēi.", "I want a glass too."],
        ["“好，可是你要先说一声‘喵’。”", "Hǎo, kě shì nǐ yào xiān shuō yì shēng miāo.", "“OK, but you have to meow first.”"],
      ],
      [
        ["弟弟打开门。桌上有三个杯子，上面有我们三个的名字。小猫已经在喝我的牛奶了。", "Dì di dǎ kāi mén. Zhuō shàng yǒu sān gè bēi zǐ, shàng miàn yǒu wǒ men sān gè de míng zì. Xiǎo māo yǐ jīng zài hē wǒ de niú nǎi le.", "My brother opens the door. Three cups on the table have our names on them. The cat is already drinking my milk."],
        ["我喝你的。", "Wǒ hē nǐ de.", "I’ll drink yours."],
        ["他笑了：“我今天是小猫。那杯也是我的。”", "Tā xiào le: Wǒ jīn tiān shì xiǎo māo. Nà bēi yě shì wǒ de.", "He laughs. “I’m the cat today. That one is mine too.”"],
        ["喵！", "Miāo!", "Meow!"],
        ["弟弟给我一杯牛奶。小猫也叫了。他说：“你已经喝过了！”", "Dì di gěi wǒ yì bēi niú nǎi. Xiǎo māo yě jiào le. Tā shuō: Nǐ yǐ jīng hē guò le!", "My brother hands me some milk. The cat meows too. “You’ve had yours already!”"],
      ],
    ]),
  conversation("1", 1,
    ["晚上十点，爸爸从很远的地方给我打电话。那边很安静。他问：“你睡了吗？”", "Wǎn shang shí diǎn, bà ba cóng hěn yuǎn de dì fang gěi wǒ dǎ diàn huà. Nà biān hěn ān jìng. Tā wèn: Nǐ shuì le ma?", "At ten at night, Dad calls me from far away. It’s very quiet there. “Are you asleep?”"], [
      [
        ["我走到窗前。月亮很大。爸爸说：“你看，月亮下面有一辆白色的车。”", "Wǒ zǒu dào chuāng qián. Yuè liàng hěn dà. Bà ba shuō: Nǐ kàn, yuè liàng xià miàn yǒu yí liàng bái sè de chē.", "I go to the window. The moon is huge. Dad says, “Look, there’s a white car under the moon.”"],
        ["你怎么知道？", "Nǐ zěn me zhī dao?", "How do you know?"],
        ["“我也在看啊。”", "Wǒ yě zài kàn a.", "“I’m looking too.”"],
        ["我看不见。", "Wǒ kàn bú jiàn.", "I can’t see it."],
        ["“那我开一下灯。”", "Nà wǒ kāi yí xià dēng.", "“Then I’ll turn on the light.”"],
      ],
      [
        ["楼下的车灯亮了。爸爸站在车边，左手拿着手机，右手拿着我最喜欢吃的东西。", "Lóu xià de chē dēng liàng le. Bà bà zhàn zài chē biān, zuǒ shǒu ná zhe shǒu jī, yòu shǒu ná zhe wǒ zuì xǐ huan chī de dōng xi.", "The car lights come on downstairs. Dad stands by the car with his phone in his left hand and my favorite food in his right."],
        ["我下去！", "Wǒ xià qù!", "I’m coming down!"],
        ["我跑到楼下。爸爸说：“小声点儿，你妈妈以为我明天才回来。”", "Wǒ pǎo dào lóu xià. Bà ba shuō: Xiǎo shēng diǎnr, nǐ mā ma yǐ wéi wǒ míng tiān cái huí lái.", "I run downstairs. “Quiet,” Dad says. “Mom thinks I’m coming back tomorrow.”"],
        ["快上来！", "Kuài shàng lái!", "Come upstairs!"],
        ["门一开，妈妈就问：“我的呢？”爸爸从身后拿出第二个包。", "Mén yì kāi, mā ma jiù wèn: Wǒ de ne? Bà ba cóng shēn hòu ná chū dì èr gè bāo.", "As the door opens, Mom asks, “Where’s mine?” Dad pulls a second bag from behind his back."],
      ],
    ]),
  conversation("1", 2,
    ["我第一次去姐姐工作的店。店里一个人也没有。她拿出一个小本子，问我：“你喝什么？”", "Wǒ dì yī cì qù jiě jie gōng zuò de diàn. Diàn lǐ yí gè rén yě méi yǒu. Tā ná chū yí gè xiǎo běn zi, wèn wǒ: Nǐ hē shén me?", "It’s my first visit to the shop where my sister works. It’s empty. She takes out a notebook and asks, “What would you like to drink?”"], [
      [
        ["姐姐写了半天，给我两杯水。她说：“一杯是今天的，一杯是明天的。”", "Jiě jie xiě le bàn tiān, gěi wǒ liǎng bēi shuǐ. Tā shuō: Yì bēi shì jīn tiān de, yì bēi shì míng tiān de.", "My sister writes for ages, then brings two glasses of water. “One for today and one for tomorrow.”"],
        ["明天我不来。", "Míng tiān wǒ bù lái.", "I won’t come tomorrow."],
        ["“那你今天多坐一会儿。”", "Nà nǐ jīn tiān duō zuò yí huìr.", "“Then stay a little longer today.”"],
        ["你喝一杯吧。", "Nǐ hē yì bēi ba.", "Have one yourself."],
        ["她坐下来：“我也想休息一下。”", "Tā zuò xià lái: Wǒ yě xiǎng xiū xi yí xià.", "She sits down. “I’d like a break too.”"],
      ],
      [
        ["她把本子给我看。上面写着：“今天，弟弟来了。明天，我要去很远的地方工作。”", "Tā bǎ běn zi gěi wǒ kàn. Shàng miàn xiě zhe: Jīn tiān, dì di lái le. Míng tiān, wǒ yào qù hěn yuǎn de dì fang gōng zuò.", "She shows me the notebook. It says, “Today my brother came. Tomorrow I leave for a job far away.”"],
        ["我能去看你吗？", "Wǒ néng qù kàn nǐ ma?", "Can I visit you?"],
        ["她又写了一行：“后天，弟弟也来。”", "Tā yòu xiě le yì háng: Hòu tiān, dì di yě lái.", "She adds a line. “The day after tomorrow, my brother comes too.”"],
        ["那我慢慢喝。", "Nà wǒ màn màn hē.", "Then I’ll drink slowly."],
        ["我们一直坐到天黑。第二杯水，谁也没喝。", "Wǒ men yì zhí zuò dào tiān hēi. Dì èr bēi shuǐ, shéi yě méi hē.", "We sit until dark. Neither of us touches the second glass."],
      ],
    ]),
  conversation("2", 0,
    ["这是今天最后一班车。我和朋友买了两张票，可是车站有两辆一样的车。他在电话里喊：“你在哪儿？车要开了！”", "Zhè shì jīn tiān zuì hòu yì bān chē. Wǒ hé péng yǒu mǎi le liǎng zhāng piào, kě shì chē zhàn yǒu liǎng liàng yí yàng de chē. Tā zài diàn huà lǐ hǎn: Nǐ zài nǎr? Chē yào kāi le!", "It’s the last bus today. My friend and I bought two tickets, but two identical buses are at the station. He shouts on the phone, “Where are you? We’re leaving!”"], [
      [
        ["我从窗户往外看。他站在两辆车中间，手里拿着两张票，一张去北京，一张去上海。", "Wǒ cóng chuāng hù wǎng wài kàn. Tā zhàn zài liǎng liàng chē zhōng jiān, shǒu lǐ ná zhe liǎng zhāng piào, yì zhāng qù běi jīng, yì zhāng qù shàng hǎi.", "I look out the window. He’s between the buses holding two tickets, one to Beijing and one to Shanghai."],
        ["我们去哪儿？", "Wǒ men qù nǎr?", "Where are we going?"],
        ["“你说想去北京，我想去上海。”", "Nǐ shuō xiǎng qù běi jīng, wǒ xiǎng qù shàng hǎi.", "“You wanted Beijing. I wanted Shanghai.”"],
        ["你买错票了？", "Nǐ mǎi cuò piào le?", "Did you buy the wrong tickets?"],
        ["“没买错。你看看手机。”", "Méi mǎi cuò. Nǐ kàn kàn shǒu jī.", "“I got the right ones. Check your phone.”"],
      ],
      [
        ["手机上有两张昨天的照片。我们都给对方买了票。现在有四张票，两个人，还有一分钟。", "Shǒu jī shàng yǒu liǎng zhāng zuó tiān de zhào piàn. Wǒ men dōu gěi duì fāng mǎi le piào. Xiàn zài yǒu sì zhāng piào, liǎng gè rén, hái yǒu yì fēn zhōng.", "There are two photos from yesterday on my phone. We both bought tickets for each other. Now we have four tickets, two people and one minute."],
        ["先去北京吧。", "Xiān qù běi jīng ba.", "Let’s go to Beijing first."],
        ["他上了车，问我：“那明天去上海的票，谁买？”", "Tā shàng le chē, wèn wǒ: Nà míng tiān qù shàng hǎi de piào, shéi mǎi?", "He gets on. “So who’s buying tomorrow’s tickets to Shanghai?”"],
        ["你来选。", "Nǐ lái xuǎn.", "You choose."],
        ["他拉着我下了车：“我选车站旁边那家面馆。先吃饭。”", "Tā lā zhe wǒ xià le chē: Wǒ xuǎn chē zhàn páng biān nà jiā miàn guǎn. Xiān chī fàn.", "He pulls me off the bus. “I choose the noodle shop by the station. Let’s eat first.”"],
      ],
    ]),
  conversation("2", 1,
    ["我把一个很大的蛋糕放在桌上。新来的同学看了看我，又看了看大家：“你怎么知道今天是我的生日？”", "Wǒ bǎ yí gè hěn dà de dàn gāo fàng zài zhuō shàng. Xīn lái de tóng xué kàn le kàn wǒ, yòu kàn le kàn dà jiā: Nǐ zěn me zhī dao jīn tiān shì wǒ de shēng rì?", "I put a big cake on the table. The new student looks at me, then everyone else. “How did you know it was my birthday?”"], [
      [
        ["老师从门外走进来，手里也拿着一个蛋糕。两个蛋糕上写着一样的名字，连颜色都一样。", "Lǎo shī cóng mén wài zǒu jìn lái, shǒu lǐ yě ná zhe yí gè dàn gāo. Liǎng gè dàn gāo shàng xiě zhe yí yàng de míng zì, lián yán sè dōu yí yàng.", "Our teacher walks in with another cake. The names on the cakes match. Even the colors are the same."],
        ["老师，您也叫小林？", "Lǎo shī, nín yě jiào xiǎo lín?", "Is your name Xiaolin too?"],
        ["老师笑了：“以前大家都这么叫我。”", "Lǎo shī xiào le: Yǐ qián dà jiā dōu zhè me jiào wǒ.", "The teacher smiles. “That’s what everyone used to call me.”"],
        ["今天还有谁过生日？", "Jīn tiān hái yǒu shéi guò shēng rì?", "Who else has a birthday today?"],
        ["老师说：“今天我四十岁。”", "Lǎo shī shuō: Jīn tiān wǒ sì shí suì.", "“I’m forty today,” says our teacher."],
      ],
      [
        ["老师说，她小时候每年都想吃两个蛋糕。小林把自己的蛋糕推到老师面前：“今年可以了。”", "Lǎo shī shuō, tā xiǎo shí hou měi nián dōu xiǎng chī liǎng gè dàn gāo. Xiǎo lín bǎ zì jǐ de dàn gāo tuī dào lǎo shī miàn qián: Jīn nián kě yǐ le.", "Our teacher says she wished for two birthday cakes every year as a child. Xiaolin slides hers over. “This year you can.”"],
        ["那小林吃什么？", "Nà xiǎo lín chī shén me?", "What will Xiaolin eat?"],
        ["老师把两个蛋糕都切成两半：“她也吃两个。”", "Lǎo shī bǎ liǎng gè dàn gāo dōu qiè chéng liǎng bàn: Tā yě chī liǎng gè.", "The teacher halves both cakes. “She gets two as well.”"],
        ["我们一起唱歌吧。", "Wǒ men yì qǐ chàng gē ba.", "Let’s sing together."],
        ["唱到名字的时候，大家都看着老师。她和小林一起站起来，给大家唱完了最后一句。", "Chàng dào míng zì de shí hou, dà jiā dōu kàn zhe lǎo shī. Tā hé xiǎo lín yì qǐ zhàn qǐ lái, gěi dà jiā chàng wán le zuì hòu yí jù.", "When we get to the name, everyone looks at our teacher. She and Xiaolin stand up and sing the last line for us."],
      ],
    ]),
  conversation("3", 0,
    ["咖啡店快关门了，最后一个客人还坐在窗边。我正要把门口的椅子搬进来，她突然问我：“雨这么大，你怎么回家？”", "Kā fēi diàn kuài guān mén le, zuì hòu yí gè kè rén hái zuò zài chuāng biān. Wǒ zhèng yào bǎ mén kǒu de yǐ zǐ bān jìn lái, tā tū rán wèn wǒ: Yǔ zhè me dà, nǐ zěn me huí jiā?", "The café is closing and the last customer still sits by the window. As I bring in the chairs, she asks, “How will you get home in this rain?”"], [
      [
        ["她把一把坏了的伞放在桌子上。伞上有个小小的名字，是我上小学时一笔一笔写上去的。", "Tā bǎ yi bǎ huài le de sǎn fàng zài zhuō zi shàng. Sǎn shàng yǒu gè xiǎo xiǎo de míng zì, shì wǒ shàng xiǎo xué shí yì bǐ yì bǐ xiě shàng qù de.", "She lays a broken umbrella on the table. I recognize the tiny name I carefully wrote on it in elementary school."],
        ["这是我的伞！", "Zhè shì wǒ de sǎn!", "That’s my umbrella!"],
        ["“我知道。你借给我以后，第二天就搬家了。”", "Wǒ zhī dao. Nǐ jiè gěi wǒ yǐ hòu, dì èr tiān jiù bān jiā le.", "“I know. You moved the day after you lent it to me.”"],
        ["你一直带着它？", "Nǐ yì zhí dài zhe tā?", "Have you carried it all this time?"],
        ["“只在下雨的时候。万一又遇到你呢？”", "Zhǐ zài xià yǔ de shí hou. Wàn yī yòu yù dào nǐ ne?", "“Only on rainy days. What if I ran into you again?”"],
      ],
      [
        ["我想起来了。那年我把伞给了一个不认识的女孩，自己跑回了家。今天她在这里等了我三个小时。", "Wǒ xiǎng qǐ lái le. Nà nián wǒ bǎ sǎn gěi le yí gè bú rèn shi de nǚ hái, zì jǐ pǎo huí le jiā. Jīn tiān tā zài zhè lǐ děng le wǒ sān gè xiǎo shí.", "Now I remember. I gave my umbrella to a girl I didn’t know and ran home. Today she’s waited here for me for three hours."],
        ["这次我送你。", "Zhè cì wǒ sòng nǐ.", "I’ll walk you home this time."],
        ["我们刚走出店门，雨就停了。她把伞打开：“没关系，慢慢走。”", "Wǒ men gāng zǒu chū diàn mén, yǔ jiù tíng le. Tā bǎ sǎn dǎ kāi: Méi guān xì, màn màn zǒu.", "The rain stops just as we step outside. She opens the umbrella. “That’s fine. Let’s take our time.”"],
        ["你怎么找到我的？", "Nǐ zěn me zhǎo dào wǒ de?", "How did you find me?"],
        ["她指着门上的字：“你写的‘明天见’，那个‘明’字还是那么大。”", "Tā zhǐ zhe mén shàng de zì: Nǐ xiě de míng tiān jiàn, nà ge míng zì hái shì nà me dà.", "She points to “See you tomorrow” on the door. “You still write 明 so big.”"],
      ],
    ]),
  conversation("3", 1,
    ["火车上，一个男人一直看着我手里的书。等我终于看完最后一页，他才笑着问：“我们以前是不是见过？”", "Huǒ chē shàng, yí gè nán rén yì zhí kàn zhe wǒ shǒu lǐ de shū. Děng wǒ zhōng yú kàn wán zuì hòu yí yè, tā cái xiào zhe wèn: Wǒ men yǐ qián shì bu shì jiàn guò?", "On the train a man keeps looking at my book. Only when I finish the last page does he smile and ask, “Have we met before?”"], [
      [
        ["他拿出一本一样的书，翻到最后一页。上面有两行字，一行是他写的，另一行我也很熟悉。", "Tā ná chū yì běn yí yàng de shū, fān dào zuì hòu yí yè. Shàng miàn yǒu liǎng háng zì, yì háng shì tā xiě de, lìng yì háng wǒ yě hěn shú xī.", "He opens an identical book to the last page. There are two lines of handwriting. One is his. The other looks familiar too."],
        ["是我写的吗？", "Shì wǒ xiě de ma?", "Did I write that?"],
        ["“你写的字可没这么好看。”", "Nǐ xiě de zì kě méi zhè me hǎo kàn.", "“Your handwriting wasn’t nearly this nice.”"],
        ["让我看看。", "Ràng wǒ kàn kàn.", "Let me see."],
        ["“别笑，这是我第一次给人写信。”", "Bié xiào, zhè shì wǒ dì yī cì gěi rén xiě xìn.", "“Don’t laugh. This was my first letter to anyone.”"],
      ],
      [
        ["那是我哥哥的字：“把书给我妹妹，她喜欢看书。”下面是这个男人的回答：“可是我想跟她说话。”", "Nà shì wǒ gē ge de zì: Bǎ shū gěi wǒ mèi mei, tā xǐ huan kàn shū. Xià miàn shì zhè ge nán rén de huí dá: Kě shì wǒ xiǎng gēn tā shuō huà.", "It’s my brother’s writing. “Give the book to my sister. She likes to read.” The man wrote back, “But I want to talk to her.”"],
        ["你等了多久？", "Nǐ děng le duō jiǔ?", "How long have you waited?"],
        ["“今天？两个小时。上一次？三年。”", "Jīn tiān? Liǎng gè xiǎo shí. Shàng yí cì? Sān nián.", "“Today? Two hours. Last time? Three years.”"],
        ["那你现在说吧。", "Nà nǐ xiàn zài shuō ba.", "Go on, then."],
        ["他认真地问：“最后一页是什么意思？我看了三次也没看懂。”", "Tā rèn zhēn de wèn: Zuì hòu yí yè shì shén me yì sī? Wǒ kàn le sān cì yě méi kàn dǒng.", "He asks earnestly, “What does the last page mean? I’ve read it three times and I still don’t get it.”"],
      ],
    ]),
  conversation("4", 0,
    ["电影快开始了，银幕上已经出现了第一个广告。她把两张票放在灯下看了看，又数了一遍空座位：“整个电影院就我们两个？”", "Diàn yǐng kuài kāi shǐ le, yín mù shàng yǐ jīng chū xiàn le dì yī gè guǎng gào. Tā bǎ liǎng zhāng piào fàng zài dēng xià kàn le kàn, yòu shǔ le yí biàn kòng zuò wèi: Zhěng gè diàn yǐng yuàn jiù wǒ men liǎng gè?", "The first ad is on screen. She holds our tickets up to the light and counts the empty seats again. “The whole cinema, just for us?”"], [
      [
        ["灯光暗了下来。银幕上出现了我们高中时的教室。最后一排有两个空位，桌上放着两张电影票。", "Dēng guāng àn le xià lái. Yín mù shàng chū xiàn le wǒ men gāo zhōng shí de jiào shì. Zuì hòu yì pái yǒu liǎng gè kòng wèi, zhuō shàng fàng zhe liǎng zhāng diàn yǐng piào.", "The lights dim. Our high school classroom fills the screen. In the back row sit two empty desks with movie tickets on them."],
        ["你还记得那天吗？", "Nǐ hái jì de nà tiān ma?", "Remember that day?"],
        ["“记得。我们逃了数学课，结果电影票买成了第二天的。”", "Jì de. Wǒ men táo le shù xué kè, jié guǒ diàn yǐng piào mǎi chéng le dì èr tiān de.", "“Yes. We skipped math, but we’d bought tickets for the following day.”"],
        ["看看票上的日期。", "Kàn kàn piào shàng de rì qī.", "Look at the date."],
        ["她笑了：“十年前的明天。你又买错了？”", "Tā xiào le: Shí nián qián de míng tiān. Nǐ yòu mǎi cuò le?", "She laughs. “Ten years ago tomorrow. Did you get it wrong again?”"],
      ],
      [
        ["银幕里的数学老师拿起票，对着镜头说：“我等了十年，今天终于能把那节课给你们补上了。”身后的灯亮了。", "Yín mù lǐ de shù xué lǎo shī ná qǐ piào, duì zhe jìng tóu shuō: Wǒ děng le shí nián, jīn tiān zhōng yú néng bǎ nà jié kè gěi nǐ men bǔ shàng le. Shēn hòu de dēng liàng le.", "Our math teacher picks up the tickets on screen. “I’ve waited ten years. Today you’ll finally get that lesson.” The lights come on behind us."],
        ["老师好！", "Lǎo shī hǎo!", "Hello, teacher!"],
        ["最后一排，老师站起来说：“坐下吧。今天只教你们怎么看日期。”", "Zuì hòu yì pái, lǎo shī zhàn qǐ lái shuō: Zuò xià ba. Jīn tiān zhǐ jiāo nǐ men zěn me kàn rì qī.", "Our teacher stands up in the back row. “Sit down. Today we’ll just cover how to read a date.”"],
        ["快跑！", "Kuài pǎo!", "Run!"],
        ["门一开，全班同学都站在外面，手里拿着明天的电影票。", "Mén yì kāi, quán bān tóng xué dōu zhàn zài wài miàn, shǒu lǐ ná zhe míng tiān de diàn yǐng piào.", "We open the doors. The entire class is waiting outside, holding tickets for tomorrow."],
      ],
    ]),
  conversation("4", 1,
    ["我在楼下遇见了以前的同事。他穿着一件很正式的白衬衫，看起来比刚从办公室出来的我还紧张：“面试结果怎么样？”", "Wǒ zài lóu xià yù jiàn le yǐ qián de tóng shì. Tā chuān zhe yí jiàn hěn zhèng shì de bái chèn shān, kàn qǐ lái bǐ gāng cóng bàn gōng shì chū lái de wǒ hái jǐn zhāng: Miàn shì jié guǒ zěn me yàng?", "I meet an old colleague downstairs. In a crisp white shirt, he looks even more nervous than I do coming out of the office. “How did the interview go?”"], [
      [
        ["我还没来得及解释，他就从包里拿出一张纸。上面是这家公司的地址，下面写着下午三点。他的面试还有五分钟。", "Wǒ hái méi lái de jí jiě shì, tā jiù cóng bāo lǐ ná chū yì zhāng zhǐ. Shàng miàn shì zhè jiā gōng sī de dì zhǐ, xià miàn xiě zhe xià wǔ sān diǎn. Tā de miàn shì hái yǒu wǔ fēn zhōng.", "Before I can explain, he pulls out a slip of paper with the company address and a time. Three o’clock. His interview starts in five minutes."],
        ["你也来面试？", "Nǐ yě lái miàn shì?", "You’re interviewing too?"],
        ["“对。听说新经理要自己选助手。”", "Duì. Tīng shuō xīn jīng lǐ yào zì jǐ xuǎn zhù shǒu.", "“Yes. I hear the new manager is choosing an assistant.”"],
        ["你想问我什么？", "Nǐ xiǎng wèn wǒ shén me?", "What do you want to ask me?"],
        ["“他们最爱问什么问题？我准备了一晚上。”", "Tā men zuì ài wèn shén me wèn tí? Wǒ zhǔn bèi le yì wǎn shang.", "“What’s their favorite question? I spent all night preparing.”"],
      ],
      [
        ["电梯门开了。人事部的同事叫住我：“经理，下一位到了。您刚才说的那份外地的工作，我们明天再谈。”", "Diàn tī mén kāi le. Rén shì bù de tóng shì jiào zhù wǒ: Jīng lǐ, xià yí wèi dào le. Nín gāng cái shuō de nà fèn wài dì de gōng zuò, wǒ men míng tiān zài tán.", "The elevator opens. Someone from HR calls to me. “The next candidate is here, boss. We’ll discuss that out-of-town position tomorrow.”"],
        ["请介绍一下自己。", "Qǐng jiè shào yí xià zì jǐ.", "Please introduce yourself."],
        ["他坐得笔直：“我最大的优点是，认识经理这么多年，今天才知道他是经理。”", "Tā zuò de bǐ zhí: Wǒ zuì dà de yōu diǎn shì, rèn shi jīng lǐ zhè me duō nián, jīn tiān cái zhī dao tā shì jīng lǐ.", "He sits up straight. “My greatest strength? I’ve known the manager for years and only found out today that he’s the manager.”"],
        ["先喝杯水吧。", "Xiān hē bēi shuǐ ba.", "Have some water first."],
        ["他接过杯子：“刚才在楼下的回答，能不能让我重新说一遍？”", "Tā jiē guò bēi zi: Gāng cái zài lóu xià de huí dá, néng bu néng ràng wǒ chóng xīn shuō yí biàn?", "He takes the glass. “Could I have another try at what I said downstairs?”"],
      ],
    ]),
  conversation("5", 0,
    ["同事约我到公司对面的餐厅，特意选了离门最远的位置。她把手机关了，等服务员走远，才压低声音问：“你能替我保密吗？”", "Tóng shì yuē wǒ dào gōng sī duì miàn de cān tīng, tè yì xuǎn le lí mén zuì yuǎn de wèi zhì. Tā bǎ shǒu jī guān le, děng fú wù yuán zǒu yuǎn, cái yā dī shēng yīn wèn: Nǐ néng tì wǒ bǎo mì ma?", "A colleague invites me to lunch and picks the table farthest from the door. She switches off her phone and waits for the waiter to leave. “Can you keep a secret?”"], [
      [
        ["她从包里掏出一个信封，封面上写着我的名字。我刚想拆开，她却按住了我的手：“先猜猜，谁比你早知道一分钟？”", "Tā cóng bāo lǐ tāo chū yí gè xìn fēng, fēng miàn shàng xiě zhe wǒ de míng zì. Wǒ gāng xiǎng chāi kāi, tā què àn zhù le wǒ de shǒu: Xiān cāi cāi, shéi bǐ nǐ zǎo zhī dao yì fēn zhōng?", "She takes out an envelope with my name on it. As I open it she stops me. “Guess who found out a minute before you did?”"],
        ["坐在后面的经理？", "Zuò zài hòu miàn de jīng lǐ?", "The manager behind us?"],
        ["她猛地转身。经理正举起菜单，假装研究一道凉菜。", "Tā měng dì zhuǎn shēn. Jīng lǐ zhèng jǔ qǐ cài dān, jiǎ zhuāng yán jiū yí dào liáng cài.", "She whirls around. Our manager is holding up a menu, pretending to study a cold dish."],
        ["刚才的服务员？", "Gāng cái de fú wù yuán?", "Our waiter?"],
        ["“他是我弟弟。这家店是我爸开的。”", "Tā shì wǒ dì di. Zhè jiā diàn shì wǒ bà kāi de.", "“He’s my brother. My dad owns this place.”"],
      ],
      [
        ["信封里是一张两个人的机票订单。她指着第二个名字说：“我丈夫一直不敢亲口告诉你，他怕你不同意我们一起走。”", "Xìn fēng lǐ shì yì zhāng liǎng gè rén de jī piào dìng dān. Tā zhǐ zhe dì èr gè míng zì shuō: Wǒ zhàng fū yì zhí bù gǎn qīn kǒu gào sù nǐ, tā pà nǐ bù tóng yì wǒ men yì qǐ zǒu.", "The envelope holds a flight reservation for two. She points at the second name. “My husband was afraid to tell you in person. He thought you’d object to us going together.”"],
        ["我哥什么时候这么胆小了？", "Wǒ gē shén me shí hou zhè me dǎn xiǎo le?", "Since when is my brother so timid?"],
        ["菜单后面传来一声咳嗽。我哥小声说：“从你当上我妹妹的第一天起。”", "Cài dān hòu miàn chuán lái yì shēng ké sou. Wǒ gē xiǎo shēng shuō: Cóng nǐ dāng shàng wǒ mèi mei de dì yī tiān qǐ.", "There’s a cough behind the menu. My brother mutters, “Since the day you became my little sister.”"],
        ["所以谁来照顾你们的狗？", "Suǒ yǐ shéi lái zhào gù nǐ men de gǒu?", "So who looks after your dog?"],
        ["她松了口气，把信封翻过来。背面密密麻麻地写满了喂狗的注意事项。", "Tā sōng le kǒu qì, bǎ xìn fēng fān guò lái. Bèi miàn mì mì má má dì xiě mǎn le wèi gǒu de zhù yì shì xiàng.", "She breathes out and turns the envelope over. The back is covered with instructions for feeding the dog."],
      ],
    ]),
  conversation("5", 1,
    ["整理毕业旅行的相册时，朋友突然把电脑转向我。相册里有七十九张照片，编号却排到了八十。她问：“你为什么把那张照片删了？”", "Zhěng lǐ bì yè lǚ xíng de xiàng cè shí, péng yǒu tū rán bǎ diàn nǎo zhuǎn xiàng wǒ. Xiàng cè lǐ yǒu qī shí jiǔ zhāng zhào piàn, biān hào què pái dào le bā shí. Tā wèn: Nǐ wèi shén me bǎ nà zhāng zhào piàn shān le?", "Sorting our graduation trip album, a friend turns the computer toward me. There are 79 photos, numbered up to 80. “Why did you delete that one?”"], [
      [
        ["我从回收站里找回照片。我们在海边笑得东倒西歪，远处有个男人站在水里，双手高高举着一双红色的鞋。", "Wǒ cóng huí shōu zhàn lǐ zhǎo huí zhào piàn. Wǒ men zài hǎi biān xiào de dōng dǎo xī wāi, yuǎn chù yǒu gè nán rén zhàn zài shuǐ lǐ, shuāng shǒu gāo gāo jǔ zhe yì shuāng hóng sè de xié.", "I recover the photo. We’re doubled over laughing on the beach. In the distance a man stands in the water holding a pair of red shoes over his head."],
        ["他在干什么？", "Tā zài gàn shén me?", "What’s he doing?"],
        ["“那天涨潮，我把鞋忘在沙滩上了。”", "Nà tiān zhǎng cháo, wǒ bǎ xié wàng zài shā tān shàng le.", "“The tide came in that day. I’d left my shoes on the sand.”"],
        ["把背景放大看看。", "Bǎ bèi jǐng fàng dà kàn kàn.", "Let’s zoom in on the background."],
        ["男人的裤子湿到了膝盖，脸上却挂着特别得意的笑容。", "Nán rén de kù zǐ shī dào le xī gài, liǎn shàng què guà zhe tè bié dé yì de xiào róng.", "His pants are soaked to the knees, but he’s wearing a triumphant grin."],
      ],
      [
        ["她说，父亲一向负责给全家拍照，几乎从不出现在镜头里。这竟然是那次旅行中，父女俩唯一的一张合影。", "Tā shuō, fù qīn yí xiàng fù zé gěi quán jiā pāi zhào, jī hū cóng bù chū xiàn zài jìng tóu lǐ. Zhè jìng rán shì nà cì lǚ xíng zhōng, fù nǚ liǎ wéi yī de yì zhāng hé yǐng.", "Her father always took the family pictures, so he was hardly ever in them. This turns out to be the only photo of the two of them on that trip."],
        ["我把其他人裁掉吧。", "Wǒ bǎ qí tā rén cái diào ba.", "Shall I crop everyone else out?"],
        ["“千万别。他后来告诉我，他举着鞋等了半天，就是想逗你们笑。”", "Qiān wàn bié. Tā hòu lái gào sù wǒ, tā jǔ zhe xié děng le bàn tiān, jiù shì xiǎng dòu nǐ men xiào.", "“Please don’t. He told me he stood there holding those shoes just to make you all laugh.”"],
        ["给他寄一张吧。", "Gěi tā jì yì zhāng ba.", "Let’s send him a copy."],
        ["一周后，他寄来同一天拍的另一张照片。我们背对着大海，他在水里拍我们。", "Yì zhōu hòu, tā jì lái tóng yì tiān pāi de lìng yì zhāng zhào piàn. Wǒ men bèi duì zhe dà hǎi, tā zài shuǐ lǐ pāi wǒ men.", "A week later he sends another shot from that day. Our backs are to the sea. He took it standing in the water."],
      ],
    ]),
  conversation("6", 0,
    ["录音笔的红灯刚刚熄灭，记者便把窗帘拉上了。楼下那辆灰色轿车从采访开始就没挪过位置。她把笔记本推到我面前：“这段采访能公开吗？”", "Lù yīn bǐ de hóng dēng gāng gāng xī miè, jì zhě biàn bǎ chuāng lián lā shàng le. Lóu xià nà liàng huī sè jiào chē cóng cǎi fǎng kāi shǐ jiù méi nuó guò wèi zhì. Tā bǎ bǐ jì běn tuī dào wǒ miàn qián: Zhè duàn cǎi fǎng néng gōng kāi ma?", "As the recorder light goes out, the reporter shuts the curtains. A gray sedan has been downstairs since the interview began. She slides me her notebook. “May we publish this interview?”"], [
      [
        ["我逐行核对笔记，发现每次提到事故发生的时间，她都在旁边画了一个问号。三个目击者的证词恰好相差十七分钟。", "Wǒ zhú háng hé duì bǐ jì, fā xiàn měi cì tí dào shì gù fā shēng de shí jiān, tā dōu zài páng biān huà le yí gè wèn hào. Sān gè mù jī zhě de zhèng cí qià hǎo xiāng chà shí qī fēn zhōng.", "I check her notes line by line. Each time the accident time comes up, she’s drawn a question mark. The three witness accounts differ by exactly seventeen minutes each."],
        ["你怀疑有人串供？", "Nǐ huái yí yǒu rén chuàn gòng?", "Do you suspect collusion?"],
        ["“恰恰相反。事先商量过的人，往往连细节都一致。”", "Qià qià xiāng fǎn. Shì xiān shāng liáng guò de rén, wǎng wǎng lián xì jié dōu yí zhì.", "“Quite the opposite. People who coordinate accounts often agree down to the last detail.”"],
        ["他们看的是同一块表吗？", "Tā men kàn de shì tóng yí kuài biǎo ma?", "Were they looking at the same clock?"],
        ["她翻出三张照片。车站大厅那座挂钟的分针纹丝不动。", "Tā fān chū sān zhāng zhào piàn. Chē zhàn dà tīng nà zuò guà zhōng de fēn zhēn wén sī bú dòng.", "She finds three pictures. The minute hand on the station clock is perfectly still."],
      ],
      [
        ["她指着照片角落的灰色轿车。那是车站的巡逻车，每隔十七分钟绕行一圈。三个目击者描述的，可能是三次不同的事故。", "Tā zhǐ zhe zhào piàn jiǎo luò de huī sè jiào chē. Nà shì chē zhàn de xún luó chē, měi gé shí qī fēn zhōng rào xíng yì quān. Sān gè mù jī zhě miáo shù de, kě néng shì sān cì bù tóng de shì gù.", "She points to a gray sedan in the corner. It’s the station patrol car. Each circuit takes seventeen minutes. The witnesses may have described three separate accidents."],
        ["我们下楼问问司机。", "Wǒ men xià lóu wèn wèn sī jī.", "Let’s ask the driver downstairs."],
        ["司机递给我们三份报案记录：“我等了一下午，总算有人来问第二次了。”", "Sī jī dì gěi wǒ men sān fèn bào àn jì lù: Wǒ děng le yí xià wǔ, zǒng suàn yǒu rén lái wèn dì èr cì le.", "The driver hands us three incident reports. “I’ve waited all afternoon for someone to ask about the second one.”"],
        ["再听一遍录音。", "Zài tīng yí biàn lù yīn.", "Play the recording again."],
        ["每次刹车声响起之前，广播里念的都是不同的车次。记者把标题里的“一起”划掉了。", "Měi cì shā chē shēng xiǎng qǐ zhī qián, guǎng bō lǐ niàn de dōu shì bù tóng de chē cì. Jì zhě bǎ biāo tí lǐ de yì qǐ huà diào le.", "A different train is announced before each screech of brakes. The reporter strikes “one” from the headline."],
      ],
    ]),
  conversation("6", 1,
    ["拍卖师已经第三次报出底价，台下依然无人举牌。坐在身旁的收藏家凑近我，语气里带着几分挑衅：“你凭什么断定这是赝品？”", "Pāi mài shī yǐ jīng dì sān cì bào chū dǐ jià, tái xià yī rán wú rén jǔ pái. Zuò zài shēn páng de shōu cáng jiā còu jìn wǒ, yǔ qì lǐ dài zhe jǐ fēn tiǎo xìn: Nǐ píng shén me duàn dìng zhè shì yàn pǐn?", "The auctioneer repeats the opening price for the third time. Still no paddles. A collector beside me leans over, almost daring me. “What makes you so sure it’s a fake?”"], [
      [
        ["我请工作人员把画翻过来。旧木框背面刻着一排深浅不一的短线，旁边标着年份。收藏家忽然摘下眼镜，俯下身去。", "Wǒ qǐng gōng zuò rén yuán bǎ huà fān guò lái. Jiù mù kuàng bèi miàn kè zhe yì pái shēn qiǎn bù yī de duǎn xiàn, páng biān biāo zhe nián fèn. Shōu cáng jiā hū rán zhāi xià yǎn jìng, fǔ xià shēn qù.", "I ask the staff to turn the painting around. Uneven notches cut into the old wooden frame have years beside them. The collector takes off his glasses and bends closer."],
        ["您看得懂这些记号？", "Nín kàn de dǒng zhè xiē jì hào?", "Can you read those marks?"],
        ["“我父亲每年生日都让我靠着这个框，量一次身高。”", "Wǒ fù qīn měi nián shēng rì dōu ràng wǒ kào zhe zhè ge kuàng, liáng yí cì shēn gāo.", "“On every birthday my father measured my height against this frame.”"],
        ["我只想买这个框。", "Wǒ zhǐ xiǎng mǎi zhè ge kuàng.", "I only want the frame."],
        ["他沉默了几秒：“那恐怕我们得竞争到底了。”", "Tā chén mò le jǐ miǎo: Nà kǒng pà wǒ men děi jìng zhēng dào dǐ le.", "He falls silent for a few seconds. “Then I’m afraid we’ll be bidding against each other to the end.”"],
      ],
      [
        ["最高的那道刻痕旁边有两个名字。父亲生前常说，他有个失散多年的弟弟。两人最后一次见面时，个子恰好一样高。", "Zuì gāo de nà dào kè hén páng biān yǒu liǎng gè míng zì. Fù qīn shēng qián cháng shuō, tā yǒu gè shī sàn duō nián de dì di. Liǎng rén zuì hòu yí cì jiàn miàn shí, gè zi qià hǎo yí yàng gāo.", "Two names sit beside the highest notch. My late father often spoke of a younger brother he’d lost touch with. They were exactly the same height when they last met."],
        ["叔叔，还要加价吗？", "Shū shu, hái yào jiā jià ma?", "Uncle, still want to raise the bid?"],
        ["他放下号牌：“咱们家已经为这幅假画花了两代人的时间，别再多花一分钱了。”", "Tā fàng xià hào pái: Zán men jiā yǐ jīng wèi zhè fú jiǎ huà huā le liǎng dài rén de shí jiān, bié zài duō huā yì fēn qián le.", "He lowers his paddle. “Our family has spent two generations on this fake. Let’s not spend another cent.”"],
        ["把两个名字念给他听。", "Bǎ liǎng gè míng zì niàn gěi tā tīng.", "Read him the names."],
        ["他纠正了第一个字的读音。除了父亲，这是我头一次听见有人把我们家的姓念对。", "Tā jiū zhèng le dì yī gè zì de dú yīn. Chú le fù qīn, zhè shì wǒ tóu yí cì tīng jiàn yǒu rén bǎ wǒ men jiā de xìng niàn duì.", "He corrects the first syllable. Apart from my father, he’s the first person I’ve heard pronounce our family name correctly."],
      ],
    ]),
];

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
  return episode ? [...readingEdition(episode), ...otherRoute(episode)] : sections;
}
