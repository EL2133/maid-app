import type { AppData, TaskTemplate, TimetableSlot } from './types'
import { todayStr } from './util'

const V1 = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
const V2 = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4'

export const DEFAULT_SLOTS: TimetableSlot[] = [
  { id: 'slot_am', emoji: '🌅', label: { zh: '上午', en: 'Morning', tl: 'Umaga', id: 'Pagi' }, startApprox: '09:00', endApprox: '12:00' },
  { id: 'slot_pm', emoji: '🍚', label: { zh: '午飯後', en: 'After lunch', tl: 'Pagkatapos ng tanghalian', id: 'Setelah makan siang' }, startApprox: '13:30', endApprox: '16:00' },
  { id: 'slot_eve', emoji: '🌇', label: { zh: '傍晚', en: 'Evening', tl: 'Hapon / Gabi', id: 'Sore' }, startApprox: '17:00', endApprox: '19:30' },
]

const templates: TaskTemplate[] = [
  {
    id: 'tpl_laundry',
    icon: '🧺',
    title: { zh: '洗衫（洗衣機）', en: 'Laundry (washing machine)', tl: 'Maglaba (washing machine)', id: 'Mencuci baju (mesin cuci)' },
    description: {
      zh: '今日洗白色同淺色衫，深色留聽日。',
      en: 'Wash white and light-coloured clothes today. Dark clothes tomorrow.',
      tl: 'Labhan ang puti at mapusyaw na damit ngayon. Ang madilim bukas na.',
      id: 'Cuci baju putih dan warna terang hari ini. Baju gelap besok.',
    },
    estMinutes: 20,
    steps: [
      {
        id: 'st_l1',
        text: { zh: '將衫分開：白色／淺色一堆，深色一堆。', en: 'Sort clothes: white/light in one pile, dark in another.', tl: 'Ihiwalay ang damit: puti/mapusyaw sa isang tumpok, madilim sa iba.', id: 'Pisahkan baju: putih/terang satu tumpuk, gelap tumpukan lain.' },
        media: { kind: 'url', url: V1 },
      },
      {
        id: 'st_l2',
        text: { zh: '洗衣液倒到第一條線（約 1 蓋），唔使加柔順劑。', en: 'Pour detergent to the first line (about 1 cap). No softener needed.', tl: 'Ibuhos ang detergent hanggang unang linya (mga 1 takip). Hindi kailangan ng softener.', id: 'Tuang deterjen sampai garis pertama (sekitar 1 tutup). Tidak perlu pelembut.' },
        media: { kind: 'url', url: V2 },
      },
      {
        id: 'st_l3',
        text: { zh: '揀「快洗 30 分鐘」，再按開始。', en: 'Choose "Quick wash 30 min", then press Start.', tl: 'Piliin ang "Quick wash 30 min", tapos pindutin ang Start.', id: 'Pilih "Cuci cepat 30 menit", lalu tekan Start.' },
      },
      {
        id: 'st_l4',
        text: { zh: '洗完即刻晾喺露台，恤衫用衣架。', en: 'Hang clothes on the balcony right after. Use hangers for shirts.', tl: 'Isampay agad sa balkonahe. Gumamit ng hanger para sa mga polo.', id: 'Jemur di balkon segera setelah selesai. Kemeja pakai gantungan.' },
      },
    ],
  },
  {
    id: 'tpl_window',
    icon: '🪟',
    title: { zh: '抹客廳窗', en: 'Clean living room windows', tl: 'Linisin ang bintana sa sala', id: 'Bersihkan jendela ruang tamu' },
    description: {
      zh: '只抹入面，唔使出窗外，安全第一。',
      en: 'Inside only. Do not lean outside — safety first.',
      tl: 'Sa loob lang. Huwag dumungaw palabas — kaligtasan muna.',
      id: 'Hanya bagian dalam. Jangan keluar jendela — keselamatan utama.',
    },
    estMinutes: 30,
    steps: [
      {
        id: 'st_w1',
        text: { zh: '準備：玻璃水、兩條超細纖維布、刮水器。', en: 'Prepare: glass cleaner, two microfibre cloths, squeegee.', tl: 'Ihanda: panlinis ng salamin, dalawang microfiber na tela, squeegee.', id: 'Siapkan: pembersih kaca, dua kain mikrofiber, wiper kaca.' },
        media: { kind: 'url', url: V2 },
      },
      {
        id: 'st_w2',
        text: { zh: '噴少少玻璃水，由上至下用刮水器刮。', en: 'Spray a little cleaner, then squeegee from top to bottom.', tl: 'Mag-spray nang kaunti, tapos i-squeegee mula itaas pababa.', id: 'Semprot sedikit, lalu sapu dengan wiper dari atas ke bawah.' },
        media: { kind: 'url', url: V1 },
      },
      {
        id: 'st_w3',
        text: { zh: '用乾布抹窗框同窗台。', en: 'Wipe the window frame and sill with a dry cloth.', tl: 'Punasan ang frame at pasamano gamit ang tuyong tela.', id: 'Lap bingkai dan ambang jendela dengan kain kering.' },
      },
    ],
  },
  {
    id: 'tpl_dinner',
    icon: '🍳',
    title: { zh: '煮晚飯：番茄炒蛋', en: 'Dinner: tomato & egg stir-fry', tl: 'Hapunan: kamatis at itlog', id: 'Makan malam: tumis tomat telur' },
    description: {
      zh: '4 人份，少鹽。飯 6:30 前煲好。',
      en: 'For 4 people, less salt. Rice ready by 6:30.',
      tl: 'Para sa 4 na tao, kaunting asin. Handa ang kanin bago 6:30.',
      id: 'Untuk 4 orang, sedikit garam. Nasi siap sebelum 6:30.',
    },
    estMinutes: 40,
    steps: [
      {
        id: 'st_d1',
        text: { zh: '煲飯：3 杯米，水去到第 3 格。', en: 'Cook rice: 3 cups, water to line 3.', tl: 'Magsaing: 3 tasa, tubig hanggang linya 3.', id: 'Masak nasi: 3 cangkir beras, air sampai garis 3.' },
      },
      {
        id: 'st_d2',
        text: { zh: '4 個番茄切件，5 隻蛋打勻加少少鹽。', en: 'Cut 4 tomatoes into pieces. Beat 5 eggs with a little salt.', tl: 'Hiwain ang 4 na kamatis. Batihin ang 5 itlog na may kaunting asin.', id: 'Potong 4 tomat. Kocok 5 telur dengan sedikit garam.' },
        media: { kind: 'url', url: V1 },
      },
      {
        id: 'st_d3',
        text: { zh: '先炒蛋至半熟上碟，再炒番茄，最後一齊兜勻。', en: 'Scramble eggs until half-cooked, set aside. Fry tomatoes, then mix together.', tl: 'Lutuin ang itlog hanggang kalahating luto, itabi. Igisa ang kamatis, tapos paghaluin.', id: 'Orak-arik telur setengah matang, sisihkan. Tumis tomat, lalu campur.' },
        media: { kind: 'url', url: V2 },
      },
    ],
  },
  {
    id: 'tpl_dog',
    icon: '🐶',
    title: { zh: '帶 Lucky 散步', en: 'Walk Lucky (dog)', tl: 'Ipasyal si Lucky (aso)', id: 'Ajak Lucky jalan-jalan' },
    description: { zh: '公園行一個圈就得，記得帶膠袋。', en: 'One loop around the park. Bring poop bags.', tl: 'Isang ikot sa parke. Magdala ng plastic bag.', id: 'Satu putaran di taman. Bawa kantong plastik.' },
    estMinutes: 20,
    steps: [
      { id: 'st_g1', text: { zh: '扣好狗帶，帶埋水同膠袋。', en: 'Clip on the leash. Bring water and bags.', tl: 'Ikabit ang tali. Magdala ng tubig at plastic.', id: 'Pasang tali. Bawa air dan kantong.' } },
      { id: 'st_g2', text: { zh: '返屋企抹腳。', en: 'Wipe paws when back home.', tl: 'Punasan ang paa pag-uwi.', id: 'Lap kaki anjing setelah pulang.' } },
    ],
  },
]

export function createSeed(): AppData {
  const today = todayStr()
  return {
    version: 1,
    household: {
      name: 'Law 家',
      restDays: [0],
      members: [
        { id: 'm_ethan', role: 'employer', name: 'Ethan', avatar: '👨🏻', uiLang: 'zh' },
        { id: 'm_maria', role: 'helper', name: 'Maria', avatar: '👩🏽', uiLang: 'zh' },
      ],
    },
    templates,
    defaultSlots: DEFAULT_SLOTS,
    slotsByDate: {},
    dayTasks: [
      { id: 'dt_1', date: today, templateId: 'tpl_laundry', slotId: 'slot_am', status: 'doing', stepsDone: ['st_l1'] },
      { id: 'dt_2', date: today, templateId: 'tpl_window', slotId: 'slot_pm', status: 'problem', stepsDone: [] },
      { id: 'dt_3', date: today, templateId: 'tpl_dinner', slotId: 'slot_eve', status: 'todo', stepsDone: [] },
    ],
    reports: [
      {
        id: 'rp_seed',
        date: today,
        dayTaskId: 'dt_2',
        stepId: 'st_w1',
        reason: 'supplies',
        text: 'Glass cleaner is almost empty.',
        status: 'open',
        createdAt: Date.now() - 1000 * 60 * 20,
      },
    ],
    // Laundry + dinner every weekday morning/evening — Ethan can tweak today without losing the pattern
    weekdayPlan: [
      { templateId: 'tpl_laundry', slotId: 'slot_am' },
      { templateId: 'tpl_dinner', slotId: 'slot_eve' },
    ],
  }
}
