import type { HskLevel } from "./content-types";

export type Line = [hanzi: string, pinyin: string, english: string];
export type Conversation = {
  scene: string;
  prompt: Line;
  options: [reply: Line, response: Line][];
};

export const conversations: Record<HskLevel, Conversation[]> = {
  "1": [
    {
      scene: "At the door",
      prompt: ["是你吗？", "Shì nǐ ma?", "Is that you?"],
      options: [
        [["是我。", "Shì wǒ.", "It’s me."], ["快进来！", "Kuài jìn lái!", "Come on in!"]],
        [["你是谁？", "Nǐ shì shéi?", "Who are you?"], ["我是你的猫。", "Wǒ shì nǐ de māo.", "I’m your cat."]],
      ],
    },
    {
      scene: "A late call",
      prompt: ["你睡了吗？", "Nǐ shuì le ma?", "Are you asleep?"],
      options: [
        [["还没有。", "Hái méi yǒu.", "Not yet."], ["看月亮！", "Kàn yuè liang!", "Look at the moon!"]],
        [["我睡了。", "Wǒ shuì le.", "I’m asleep."], ["那谁在说话？", "Nà shéi zài shuō huà?", "Then who’s talking?"]],
      ],
    },
    {
      scene: "Two cups",
      prompt: ["你喝什么？", "Nǐ hē shén me?", "What would you like to drink?"],
      options: [
        [["茶，谢谢。", "Chá, xiè xie.", "Tea, thanks."], ["我也喝茶。", "Wǒ yě hē chá.", "I’ll have tea too."]],
        [["水就好。", "Shuǐ jiù hǎo.", "Just water."], ["热的还是冷的？", "Rè de hái shi lěng de?", "Hot or cold?"]],
      ],
    },
  ],
  "2": [
    {
      scene: "The last train",
      prompt: ["你在哪儿？车要开了！", "Nǐ zài nǎr? Chē yào kāi le!", "Where are you? The train’s leaving!"],
      options: [
        [["我在车上。", "Wǒ zài chē shang.", "I’m on the train."], ["那你坐错车了！", "Nà nǐ zuò cuò chē le!", "Then you’re on the wrong train!"]],
        [["等我一下！", "Děng wǒ yí xià!", "Wait for me!"], ["快点，我看见你了！", "Kuài diǎn, wǒ kàn jiàn nǐ le!", "Hurry, I see you!"]],
      ],
    },
    {
      scene: "A surprise",
      prompt: ["你怎么知道今天是我的生日？", "Nǐ zěn me zhī dào jīn tiān shì wǒ de shēng rì?", "How did you know it was my birthday?"],
      options: [
        [["你昨天说了。", "Nǐ zuó tiān shuō le.", "You told me yesterday."], ["我忘了！", "Wǒ wàng le!", "I forgot!"]],
        [["我不知道啊。", "Wǒ bù zhī dào a.", "I didn’t."], ["那蛋糕是谁的？", "Nà dàn gāo shì shéi de?", "Then whose cake is that?"]],
      ],
    },
  ],
  "3": [
    {
      scene: "A rainy evening",
      prompt: ["雨这么大，你怎么回家？", "Yǔ zhè me dà, nǐ zěn me huí jiā?", "How will you get home in this rain?"],
      options: [
        [["我等雨停。", "Wǒ děng yǔ tíng.", "I’ll wait for it to stop."], ["那再坐一会儿吧。", "Nà zài zuò yí huìr ba.", "Then stay a little longer."]],
        [["我带了伞。", "Wǒ dài le sǎn.", "I brought an umbrella."], ["两个人用够大吗？", "Liǎng ge rén yòng gòu dà ma?", "Is it big enough for two?"]],
      ],
    },
    {
      scene: "A familiar face",
      prompt: ["我们以前是不是见过？", "Wǒ men yǐ qián shì bu shì jiàn guo?", "Have we met before?"],
      options: [
        [["在学校吧？", "Zài xué xiào ba?", "At school, maybe?"], ["对，你坐在我后面！", "Duì, nǐ zuò zài wǒ hòu miàn!", "Yes, you sat behind me!"]],
        [["你可能认错人了。", "Nǐ kě néng rèn cuò rén le.", "Maybe you’ve mistaken me for someone."], ["你有哥哥吗？", "Nǐ yǒu gē ge ma?", "Do you have an older brother?"]],
      ],
    },
  ],
  "4": [
    {
      scene: "An empty cinema",
      prompt: ["整个电影院就我们两个？", "Zhěng ge diàn yǐng yuàn jiù wǒ men liǎng ge?", "Just us two in the whole cinema?"],
      options: [
        [["我包场了。", "Wǒ bāo chǎng le.", "I booked the whole place."], ["难怪你不让我买票。", "Nán guài nǐ bú ràng wǒ mǎi piào.", "No wonder you wouldn’t let me buy tickets."]],
        [["别回头。", "Bié huí tóu.", "Don’t turn around."], ["后面有人在笑。", "Hòu miàn yǒu rén zài xiào.", "Someone behind us is laughing."]],
      ],
    },
    {
      scene: "A new job",
      prompt: ["面试结果怎么样？", "Miàn shì jié guǒ zěn me yàng?", "How did the interview go?"],
      options: [
        [["明天就上班。", "Míng tiān jiù shàng bān.", "I start tomorrow."], ["那今晚得庆祝一下！", "Nà jīn wǎn děi qìng zhù yí xià!", "Then we have to celebrate tonight!"]],
        [["我拒绝了。", "Wǒ jù jué le.", "I turned it down."], ["是因为要搬家吗？", "Shì yīn wèi yào bān jiā ma?", "Because you’d have to move?"]],
      ],
    },
  ],
  "5": [
    {
      scene: "A secret",
      prompt: ["你能替我保密吗？", "Nǐ néng tì wǒ bǎo mì ma?", "Can you keep a secret for me?"],
      options: [
        [["那得看是什么事。", "Nà děi kàn shì shén me shì.", "Depends what it is."], ["我打算辞职去旅行。", "Wǒ dǎ suàn cí zhí qù lǚ xíng.", "I’m planning to quit and travel."]],
        [["我保证不说。", "Wǒ bǎo zhèng bù shuō.", "I promise I won’t tell."], ["其实我已经结婚了。", "Qí shí wǒ yǐ jīng jié hūn le.", "Actually, I’m already married."]],
      ],
    },
    {
      scene: "The missing photo",
      prompt: ["你为什么把那张照片删了？", "Nǐ wèi shén me bǎ nà zhāng zhào piàn shān le?", "Why did you delete that picture?"],
      options: [
        [["背景里有个陌生人。", "Bèi jǐng lǐ yǒu ge mò shēng rén.", "A stranger was in the background."], ["那是我爸！", "Nà shì wǒ bà!", "That was my dad!"]],
        [["我怕你介意。", "Wǒ pà nǐ jiè yì.", "I thought you might mind."], ["可我特别喜欢那张。", "Kě wǒ tè bié xǐ huan nà zhāng.", "But I really liked that one."]],
      ],
    },
  ],
  "6": [
    {
      scene: "Off the record",
      prompt: ["这段采访能公开吗？", "Zhè duàn cǎi fǎng néng gōng kāi ma?", "Can we publish this interview?"],
      options: [
        [["请先隐去我的姓名。", "Qǐng xiān yǐn qù wǒ de xìng míng.", "Please remove my name first."], ["我们也会处理你的声音。", "Wǒ men yě huì chǔ lǐ nǐ de shēng yīn.", "We’ll disguise your voice too."]],
        [["等调查结束再说。", "Děng diào chá jié shù zài shuō.", "Let’s wait for the investigation to end."], ["好，我会保留原稿。", "Hǎo, wǒ huì bǎo liú yuán gǎo.", "Okay, I’ll keep the original transcript."]],
      ],
    },
    {
      scene: "The auction",
      prompt: ["你凭什么断定这是赝品？", "Nǐ píng shén me duàn dìng zhè shì yàn pǐn?", "What makes you sure it’s a fake?"],
      options: [
        [["落款的年代对不上。", "Luò kuǎn de nián dài duì bu shàng.", "The date by the signature doesn’t fit."], ["难怪卖家急着出手。", "Nán guài mài jiā jí zhe chū shǒu.", "No wonder the seller is in a hurry."]],
        [["真迹就在我家。", "Zhēn jì jiù zài wǒ jiā.", "The original is at my house."], ["那你来竞拍什么？", "Nà nǐ lái jìng pāi shén me?", "Then what are you bidding on?"]],
      ],
    },
  ],
};
