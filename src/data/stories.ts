import type { Story, StoryLine } from './types';

/**
 * Story Data（故事資料）
 * ------------------------------------------------------------
 * - 章節 range 以「整段活動的比例」表示，會依使用者選擇的 5/10/15/20 分鐘自動縮放。
 *   EP01 以 15 分鐘設計：0–3、3–6、6–10、10–13、13–15 分鐘。
 * - status 標記：
 *     'fiction'   虛構人物與情節（例如秀蘭阿嬤、阿明、攤販）
 *     'to-verify' 涉及地方文化的描述，待田野核實
 *     'general'   一般性描述或活動引導
 * - 取得預錄旁白後，在 StoryLine.audioUrl 填入音檔即會取代瀏覽器 TTS。
 */

const N = (text: string, status: StoryLine['status'] = 'general'): StoryLine => ({
  speaker: '旁白',
  text,
  kind: 'narration',
  status,
});
const GRANDMA = (text: string): StoryLine => ({
  speaker: '秀蘭阿嬤',
  text,
  kind: 'dialogue',
  status: 'fiction',
  pitch: 0.85,
  rate: 0.9,
});
const MING = (text: string): StoryLine => ({
  speaker: '阿明（神將團成員）',
  text,
  kind: 'dialogue',
  status: 'fiction',
  pitch: 0.75,
  rate: 0.95,
});
const VENDOR = (text: string): StoryLine => ({
  speaker: '菜攤老闆',
  text,
  kind: 'dialogue',
  status: 'fiction',
  pitch: 1.15,
  rate: 1.05,
});
const CUE = (text: string): StoryLine => ({ speaker: '提示', text, kind: 'cue', status: 'general' });

export const STORIES: Story[] = [
  {
    id: 'ep01',
    code: 'EP01',
    title: '蘆洲醒來的聲音',
    titleEn: 'The Sounds of Luzhou Waking Up',
    summary: '天剛亮，從湧蓮寺廟埕出發，聽見神將鼓聲、走進市場，最後在綠蔭下慢慢回家。',
    contents: '湧蓮寺・神將鼓聲・清晨街道',
    lengthLabel: '15 分鐘（依設定時間自動縮放）',
    cover: 'yonglian',
    fullDemo: true,
    chapters: [
      {
        id: 'ep01-c1',
        title: '清晨湧蓮寺',
        range: [0, 0.2],
        landscape: 'yonglian',
        rhythm: { bpmFactor: 0.9, label: '溫和暖身', rampSec: 20 },
        lines: [
          N('早安。天剛亮，蘆洲還帶著一點涼意。'),
          N('我們從湧蓮寺前的廟埕出發。遠遠的，有人點起第一炷香，鐘聲輕輕地散開。', 'to-verify'),
          N('先不用急。跟著輕輕的節拍，原地踏一踏，讓腳底慢慢醒過來。'),
          GRANDMA('少年仔，這麼早喔？來，慢慢走，身體會跟你說要多快。'),
          N('肩膀放鬆，呼吸放長。如果節拍太快，隨時可以按減號，調成你舒服的速度。'),
        ],
        cues: [{ at: 0.65, line: CUE('暖身中，呼吸順順的就好。') }],
      },
      {
        id: 'ep01-c2',
        title: '神將腳與鼓聲',
        range: [0.2, 0.4],
        landscape: 'shenjiang',
        rhythm: { bpmFactor: 1.0, label: '規律節奏', rampSec: 30 },
        lines: [
          N('廟埕的另一頭，傳來鼓聲。咚、咚，咚、咚。'),
          N('神將文化是許多蘆洲人共同的記憶。神將出巡時，步伐有它自己的節奏。', 'to-verify'),
          MING('鼓打得很密，但腳不能亂。重心穩了，步伐自然就有力。'),
          N('鼓聲可以很熱鬧，但你的腳步不需要追上它。聽著鼓，踩著你自己的節拍。'),
          N('現在進入規律的節奏。抬腿、落下，穩穩地前進。'),
        ],
        cues: [{ at: 0.6, line: CUE('維持自己的速度。覺得喘，就放慢一點。') }],
      },
      {
        id: 'ep01-c3',
        title: '傳統市場',
        range: [0.4, 0.667],
        landscape: 'market',
        rhythm: { bpmFactor: 1.0, label: '舒適持續活動', rampSec: 30 },
        lines: [
          N('穿過巷子，市場已經醒了。'),
          VENDOR('來喔來喔，今天的青菜很新鮮喔！'),
          GRANDMA('老闆，這把空心菜算我便宜一點啦。'),
          VENDOR('阿嬤每天都來，送你一根蔥啦！'),
          N('市場的聲音沒有固定節拍。有人喊價，有人寒暄，腳踏車鈴鈴地經過。'),
          N('在這些不規則的聲音裡，我們維持一個舒服、可以持續的步調。還能一邊活動、一邊說話，就剛剛好。'),
        ],
        cues: [{ at: 0.55, line: CUE('還可以說話嗎？如果有點喘，就把節拍調慢一些。') }],
      },
      {
        id: 'ep01-c4',
        title: '走向綠蔭',
        range: [0.667, 0.867],
        landscape: 'park',
        rhythm: { bpmFactor: 0.9, label: '逐漸放慢', rampSec: 45 },
        lines: [
          N('提著菜，我們往公園走。街道的聲音慢慢遠了。'),
          N('樹蔭下有風，有鳥叫。節拍也跟著，一點一點地放慢。'),
          GRANDMA('年輕的時候，我常在這附近散步。樹長大了，我也走慢了，可是還是每天走。'),
          N('讓步伐變小、變輕。手臂自然擺動，呼吸跟著放慢。'),
        ],
        cues: [{ at: 0.6, line: CUE('慢慢來，不用急著停下。') }],
      },
      {
        id: 'ep01-c5',
        title: '回到家中',
        range: [0.867, 1],
        landscape: 'home',
        rhythm: { bpmFactor: 0.8, label: '緩和與休息', rampSec: 40 },
        lines: [
          N('回到家，把門輕輕關上。'),
          N('最後這段時間，我們慢慢停下來。原地輕輕踏步，或坐下來，動一動腳踝。'),
          N('深深吸一口氣，再慢慢吐出來。'),
          N('今天，你跟著蘆洲的聲音走了一段路。謝謝你，我們下次見。'),
        ],
      },
    ],
  },
  {
    id: 'ep02',
    code: 'EP02',
    title: '市場裡的老朋友',
    titleEn: 'Friends at the Market',
    summary: '攤販、買菜與寒暄——在市場不規則的聲音裡，找到自己穩定的步調。',
    contents: '傳統市場・攤販・生活對話',
    lengthLabel: '概念試聽（約 1 分鐘旁白）',
    cover: 'market',
    fullDemo: false,
    chapters: [
      {
        id: 'ep02-preview',
        title: '概念試聽：菜攤前',
        range: [0, 1],
        landscape: 'market',
        rhythm: { bpmFactor: 1.0, label: '舒適持續活動', rampSec: 20 },
        lines: [
          N('這是 EP02 的概念試聽。'),
          N('早上九點，市場最熱鬧的時候。'),
          VENDOR('阿嬤，今天要煮什麼？'),
          GRANDMA('孫子要回來，煮一鍋排骨湯。'),
          N('完整故事仍在製作中。接下來，節拍與市場聲景會繼續陪你活動。'),
        ],
      },
    ],
  },
  {
    id: 'ep03',
    code: 'EP03',
    title: '午後的綠蔭',
    titleEn: 'An Afternoon in the Shade',
    summary: '午後的公園與街道，樹木與生活記憶，陪你放慢腳步。',
    contents: '公園・街道・樹木・生活記憶',
    lengthLabel: '概念試聽（約 1 分鐘旁白）',
    cover: 'park',
    fullDemo: false,
    chapters: [
      {
        id: 'ep03-preview',
        title: '概念試聽：樹下',
        range: [0, 1],
        landscape: 'park',
        rhythm: { bpmFactor: 0.9, label: '緩和步行', rampSec: 20 },
        lines: [
          N('這是 EP03 的概念試聽。'),
          N('午後的陽光被樹葉切成一片一片，落在步道上。'),
          GRANDMA('這棵樹，比我孫子還老喔。'),
          N('完整故事仍在製作中。接下來，節拍與公園聲景會繼續陪你活動。'),
        ],
      },
    ],
  },
];

export const STORY_MAP = Object.fromEntries(STORIES.map((s) => [s.id, s])) as Record<string, Story>;
