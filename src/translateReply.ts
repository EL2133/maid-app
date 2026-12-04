import type { Lang, ML } from './types'

/**
 * Phrase map fallback for employer free-text replies when stored machine
 * translations are missing. Not used on view for new AI calls — only local map.
 */
type Row = { match: RegExp; en: string; tl: string; id: string }

const ROWS: Row[] = [
  { match: /我買返(嚟)?(啦|喇|啊|呀)?/g, en: "I'll buy more", tl: 'Bibili ako', id: 'Saya akan beli' },
  { match: /遲啲(會)?示範(俾你睇)?/g, en: "I'll show you later", tl: 'Ipapakita ko mamaya', id: 'Nanti saya tunjukkan' },
  { match: /唔緊要/g, en: 'No problem', tl: 'OK lang', id: 'Tidak apa-apa' },
  { match: /冇問題/g, en: 'No problem', tl: 'Walang problema', id: 'Tidak masalah' },
  { match: /唔使驚/g, en: "Don't worry", tl: 'Huwag mag-alala', id: 'Jangan khawatir' },
  { match: /多謝(你)?(話我知)?/g, en: 'Thank you for telling me', tl: 'Salamat sa pagsabi', id: 'Terima kasih sudah memberi tahu' },
  { match: /跳過(先)?/g, en: 'Skip it for now', tl: 'Laktawan muna', id: 'Lewati dulu' },
  { match: /改聽日(做)?/g, en: 'Do it tomorrow instead', tl: 'Bukas na lang', id: 'Besok saja' },
  { match: /聽日(先)?(做|算)/g, en: 'Tomorrow is fine', tl: 'Bukas na', id: 'Besok saja' },
  { match: /我返到(屋企)?(先)?/g, en: "When I'm back home", tl: 'Pag-uwi ko', id: 'Setelah saya pulang' },
  { match: /放工(之後)?/g, en: 'After work', tl: 'Pagkatapos ng trabaho', id: 'Setelah kerja' },
  { match: /今晚/g, en: 'Tonight', tl: 'Ngayong gabi', id: 'Malam ini' },
  { match: /而家/g, en: 'Now', tl: 'Ngayon', id: 'Sekarang' },
  { match: /得闲|得閒/g, en: 'When free', tl: 'Kapag may oras', id: 'Kalau ada waktu' },
  { match: /用呢個/g, en: 'Use this one', tl: 'Gamitin ito', id: 'Pakai yang ini' },
  { match: /廚房(櫃|柜)?(下面|入面|裡|裏)?/g, en: 'In the kitchen (cabinet)', tl: 'Sa kusina (cabinet)', id: 'Di dapur (lemari)' },
  { match: /廁所|洗手间|洗手間/g, en: 'Bathroom', tl: 'Banyo', id: 'Kamar mandi' },
  { match: /客廳/g, en: 'Living room', tl: 'Sala', id: 'Ruang tamu' },
  { match: /雪櫃|冰箱/g, en: 'Fridge', tl: 'Ref', id: 'Kulkas' },
  { match: /洗衣液/g, en: 'Detergent', tl: 'Detergent', id: 'Deterjen' },
  { match: /玻璃水/g, en: 'Glass cleaner', tl: 'Panlinis ng salamin', id: 'Pembersih kaca' },
  { match: /唔使做(啦|喇|啊)?/g, en: "You don't need to do it", tl: 'Hindi na kailangan', id: 'Tidak perlu dikerjakan' },
  { match: /慢慢嚟|慢慢來/g, en: 'Take your time', tl: 'Dahan-dahan lang', id: 'Pelan-pelan saja' },
  { match: /小心(啲)?/g, en: 'Be careful', tl: 'Mag-ingat', id: 'Hati-hati' },
  { match: /OK|ok|Ok/g, en: 'OK', tl: 'OK', id: 'OK' },
  { match: /好嘅|好的|好呀|好啊/g, en: 'OK / alright', tl: 'Sige', id: 'Baik' },
  { match: /知道(啦|喇|咗)?/g, en: 'Got it', tl: 'Alam ko na', id: 'Sudah tahu' },
  { match: /會處理/g, en: "I'll handle it", tl: 'Aasikasuhin ko', id: 'Saya urus' },
  { match: /已經買(咗|了)/g, en: 'Already bought', tl: 'Nabili na', id: 'Sudah dibeli' },
  { match: /放喺檯|放在台/g, en: 'Put it on the table', tl: 'Ilagay sa mesa', id: 'Taruh di meja' },
  { match: /唔好爬(窗|出窗外)/g, en: "Don't lean out the window", tl: 'Huwag dumungaw sa labas', id: 'Jangan keluar jendela' },
  { match: /安全第一/g, en: 'Safety first', tl: 'Kaligtasan muna', id: 'Keselamatan utama' },
]

const EXACT: Record<string, { en: string; tl: string; id: string }> = {
  "I'll buy more": { en: "I'll buy more", tl: 'Bibili ako', id: 'Saya akan beli' },
  'No problem': { en: 'No problem', tl: 'OK lang', id: 'Tidak apa-apa' },
  'Thank you': { en: 'Thank you', tl: 'Salamat', id: 'Terima kasih' },
  'Take your time': { en: 'Take your time', tl: 'Dahan-dahan lang', id: 'Pelan-pelan saja' },
  'Safety first': { en: 'Safety first', tl: 'Kaligtasan muna', id: 'Keselamatan utama' },
}

function mostlyLatin(s: string): boolean {
  const letters = s.replace(/[^A-Za-z\u00C0-\u024F]/g, '')
  const cjk = s.replace(/[^\u4e00-\u9fff]/g, '')
  return letters.length >= 3 && letters.length >= cjk.length
}

export type TranslatedReply = {
  text: string
  original: string
  translated: boolean
  partial: boolean
  missing: boolean
}

function employerOriginal(raw: string | undefined, stored?: ML | null): string {
  if (stored?._sourceLang === 'en') {
    const en = (stored.en || '').trim()
    if (en) return en
  }
  return (raw ?? stored?.zh ?? '').trim()
}

function fromStoredMl(ml: ML, lang: Lang, original: string): TranslatedReply | null {
  if (lang === 'zh') {
    const zh = (ml.zh || '').trim()
    if (!zh) return null
    const translated = ml._sourceLang === 'en' && zh !== original
    return { text: zh, original, translated, partial: false, missing: false }
  }
  const t = (ml[lang] || '').trim()
  if (t) return { text: t, original, translated: t !== original, partial: false, missing: false }
  return null
}

/** Prefer saved textML from the API; fall back to the curated phrase map. Never calls a network translator. */
export function translateEmployerText(raw: string | undefined, lang: Lang, stored?: ML | null): TranslatedReply {
  const original = employerOriginal(raw, stored)
  if (!original) return { text: '', original: '', translated: false, partial: false, missing: false }

  if (stored) {
    const hit = fromStoredMl(stored, lang, original)
    if (hit) return hit
  }

  if (lang === 'zh') return { text: original, original, translated: false, partial: false, missing: false }

  const exact = EXACT[original]
  if (exact && lang in exact) return { text: exact[lang as 'en' | 'tl' | 'id'], original, translated: true, partial: false, missing: false }

  if (mostlyLatin(original)) {
    return { text: original, original, translated: false, partial: false, missing: lang !== 'en' }
  }

  let out = original
  let hits = 0
  for (const row of ROWS) {
    const re = new RegExp(row.match.source, row.match.flags)
    if (re.test(out)) {
      hits++
      out = out.replace(new RegExp(row.match.source, row.match.flags), row[lang as 'en' | 'tl' | 'id'])
    }
  }

  if (hits === 0) {
    return { text: original, original, translated: false, partial: false, missing: true }
  }

  const stillCjk = /[\u4e00-\u9fff]/.test(out)
  return {
    text: out,
    original,
    translated: true,
    partial: stillCjk,
    missing: false,
  }
}
