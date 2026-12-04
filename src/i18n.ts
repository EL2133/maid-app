import type { Lang, ProblemReason, QuickReplyKey, TaskStatus } from './types'

export const LANGS: { code: Lang; native: string; flag: string }[] = [
  { code: 'zh', native: '繁體中文', flag: '🇭🇰' },
  { code: 'en', native: 'English', flag: '🇬🇧' },
  { code: 'tl', native: 'Tagalog', flag: '🇵🇭' },
  { code: 'id', native: 'Bahasa Indonesia', flag: '🇮🇩' },
]

type Dict = Record<string, Record<Lang, string>>

/**
 * Helper-facing UI strings. Demo translations (EN / Tagalog / Indonesian) —
 * should be reviewed by native speakers before production (feature design §4.2).
 */
const S: Dict = {
  today: { zh: '今天', en: 'Today', tl: 'Ngayon', id: 'Hari ini' },
  schedule: { zh: '時間表', en: 'Schedule', tl: 'Iskedyul', id: 'Jadwal' },
  me: { zh: '我的', en: 'Me', tl: 'Ako', id: 'Saya' },
  hello: { zh: '你好，{name} 👋', en: 'Hi {name} 👋', tl: 'Kumusta, {name} 👋', id: 'Halo {name} 👋' },
  leftToday: { zh: '今日仲有 {n} 樣', en: '{n} things left today', tl: '{n} pa ang natitira ngayon', id: 'Masih {n} hal hari ini' },
  allDone: { zh: '今日嘅事項都做好咗，多謝你！🙏', en: 'All done for today. Thank you! 🙏', tl: 'Tapos na lahat ngayon. Salamat! 🙏', id: 'Semua selesai hari ini. Terima kasih! 🙏' },
  restDay: { zh: '今日係你嘅休息日 🌴 好好休息！', en: 'Today is your rest day 🌴 Enjoy!', tl: 'Araw ng pahinga mo ngayon 🌴 Magpahinga ka!', id: 'Hari ini hari liburmu 🌴 Selamat istirahat!' },
  noTasks: { zh: '今日未有事項。', en: 'No tasks for today yet.', tl: 'Wala pang gawain ngayon.', id: 'Belum ada tugas hari ini.' },
  steps: { zh: '{n} 個步驟', en: '{n} steps', tl: '{n} hakbang', id: '{n} langkah' },
  start: { zh: '開始', en: 'Start', tl: 'Simulan', id: 'Mulai' },
  continue: { zh: '繼續', en: 'Continue', tl: 'Ituloy', id: 'Lanjut' },
  viewAgain: { zh: '再睇', en: 'View again', tl: 'Tingnan ulit', id: 'Lihat lagi' },
  stepOf: { zh: '第 {i} / {n} 步', en: 'Step {i} of {n}', tl: 'Hakbang {i} sa {n}', id: 'Langkah {i} dari {n}' },
  doneStep: { zh: '✓ 完成此步', en: '✓ Step done', tl: '✓ Tapos ang hakbang', id: '✓ Langkah selesai' },
  undoStep: { zh: '↺ 取消完成', en: '↺ Undo', tl: '↺ Ibalik', id: '↺ Batalkan' },
  hasProblem: { zh: '🙋 有問題', en: '🙋 I have a problem', tl: '🙋 May problema', id: '🙋 Ada masalah' },
  prev: { zh: '‹ 上一步', en: '‹ Back', tl: '‹ Bumalik', id: '‹ Kembali' },
  next: { zh: '下一步 ›', en: 'Next ›', tl: 'Susunod ›', id: 'Berikutnya ›' },
  finish: { zh: '完成 🎉', en: 'Finish 🎉', tl: 'Tapos 🎉', id: 'Selesai 🎉' },
  back: { zh: '‹ 返回', en: '‹ Back', tl: '‹ Bumalik', id: '‹ Kembali' },
  noVideo: { zh: '呢步未有示範片，睇文字就得 📝', en: 'No video for this step — just read the note 📝', tl: 'Walang video dito — basahin lang ang tala 📝', id: 'Tidak ada video — baca catatannya saja 📝' },
  uploadedNoPreview: { zh: '僱主已上載片段，暫時載入唔到。請檢查網絡後再試。', en: 'Video was uploaded but cannot be loaded right now. Check your connection and try again.', tl: 'Na-upload ang video pero hindi ma-load ngayon. Tingnan ang koneksyon at subukan ulit.', id: 'Video sudah diunggah tetapi tidak dapat dimuat. Periksa jaringan dan coba lagi.' },
  translated: { zh: '🌐 已翻譯', en: '🌐 Translated', tl: '🌐 Isinalin', id: '🌐 Diterjemahkan' },
  showOriginal: { zh: '睇原文', en: 'Show original', tl: 'Ipakita ang orihinal', id: 'Lihat asli' },
  showTranslated: { zh: '睇翻譯', en: 'Show translation', tl: 'Ipakita ang salin', id: 'Lihat terjemahan' },
  notTranslated: { zh: '原文（翻譯示範中）', en: 'Original (translation coming soon)', tl: 'Orihinal (darating ang salin)', id: 'Asli (terjemahan segera)' },
  taskDoneTitle: { zh: '做好咗！多謝你 🙏', en: 'Done! Thank you 🙏', tl: 'Tapos na! Salamat 🙏', id: 'Selesai! Terima kasih 🙏' },
  backToToday: { zh: '返去今日清單', en: 'Back to today', tl: 'Bumalik sa ngayon', id: 'Kembali ke hari ini' },
  // problem report
  problemTitle: { zh: '有問題？話我知 🙋', en: 'Problem? Let us know 🙋', tl: 'May problema? Sabihin mo 🙋', id: 'Ada masalah? Beri tahu kami 🙋' },
  problemSub: { zh: '唔使驚，講出嚟大家一齊解決。', en: "Don't worry — tell us and we'll sort it out together.", tl: 'Huwag mag-alala — sabihin mo at aayusin natin.', id: 'Jangan khawatir — beri tahu dan kita selesaikan bersama.' },
  chooseReason: { zh: '揀原因', en: 'Choose a reason', tl: 'Pumili ng dahilan', id: 'Pilih alasan' },
  addNote: { zh: '想講多少少？（可以唔寫）', en: 'Anything to add? (optional)', tl: 'May idadagdag? (opsyonal)', id: 'Ada tambahan? (opsional)' },
  voiceStub: { zh: '🎤 語音留言（示範版未開放）', en: '🎤 Voice message (coming soon)', tl: '🎤 Voice message (malapit na)', id: '🎤 Pesan suara (segera)' },
  voiceComingSoon: { zh: '🎤 語音留言 · 即將推出', en: '🎤 Voice message · Coming soon', tl: '🎤 Voice message · Malapit na', id: '🎤 Pesan suara · Segera hadir' },
  moreReasons: { zh: '其他…', en: 'More reasons…', tl: 'Iba pa…', id: 'Alasan lain…' },
  hasProblemShort: { zh: '有問題', en: 'Problem', tl: 'Problema', id: 'Masalah' },
  send: { zh: '送出', en: 'Send', tl: 'Ipadala', id: 'Kirim' },
  cancel: { zh: '取消', en: 'Cancel', tl: 'Kanselahin', id: 'Batal' },
  sentTitle: { zh: '已話俾 {name} 知 ✓', en: '{name} has been told ✓', tl: 'Nasabihan na si {name} ✓', id: '{name} sudah diberi tahu ✓' },
  sentSub: { zh: '你可以先做其他嘢。', en: 'You can do other things first.', tl: 'Puwede ka munang gumawa ng iba.', id: 'Kamu bisa kerjakan hal lain dulu.' },
  ok: { zh: '好', en: 'OK', tl: 'OK', id: 'OK' },
  replied: { zh: '{name} 回覆咗：', en: '{name} replied:', tl: 'Sumagot si {name}:', id: '{name} membalas:' },
  waitingReply: { zh: '等緊回覆…', en: 'Waiting for reply…', tl: 'Naghihintay ng sagot…', id: 'Menunggu balasan…' },
  markResolved: { zh: '已解決 ✓', en: 'Resolved ✓', tl: 'Naayos na ✓', id: 'Sudah beres ✓' },
  withdraw: { zh: '撤回', en: 'Withdraw', tl: 'Bawiin', id: 'Tarik kembali' },
  myReports: { zh: '我講過嘅事', en: 'Things I told', tl: 'Mga sinabi ko', id: 'Yang sudah saya sampaikan' },
  tellEmployer: { zh: '💬 話俾僱主知（唔關任務都得）', en: '💬 Tell my employer (anything)', tl: '💬 Sabihin sa employer (kahit ano)', id: '💬 Beri tahu majikan (apa saja)' },
  general: { zh: '一般事情', en: 'General', tl: 'Pangkalahatan', id: 'Umum' },
  language: { zh: '語言', en: 'Language', tl: 'Wika', id: 'Bahasa' },
  chooseLang: { zh: '揀你嘅語言', en: 'Choose your language', tl: 'Piliin ang iyong wika', id: 'Pilih bahasamu' },
  whatSee: { zh: '👀 僱主睇到乜嘢？', en: '👀 What can my employer see?', tl: '👀 Ano ang nakikita ng employer ko?', id: '👀 Apa yang bisa dilihat majikan?' },
  canSee: { zh: '僱主睇到', en: 'Your employer CAN see', tl: 'Nakikita ng employer', id: 'Majikan BISA lihat' },
  cannotSee: { zh: '僱主睇唔到', en: 'Your employer CANNOT see', tl: 'HINDI nakikita ng employer', id: 'Majikan TIDAK bisa lihat' },
  see1: { zh: '每樣事項嘅狀態（未開始／進行中／做好咗／有問題）', en: 'Status of each task (not started / doing / done / problem)', tl: 'Status ng bawat gawain (hindi pa / ginagawa / tapos / may problema)', id: 'Status tiap tugas (belum / sedang / selesai / ada masalah)' },
  see2: { zh: '大約幾時做好（上午／下午／傍晚）', en: 'Roughly when it was done (morning / afternoon / evening)', tl: 'Halos kailan natapos (umaga / hapon / gabi)', id: 'Kira-kira kapan selesai (pagi / siang / sore)' },
  see3: { zh: '你寫俾佢嘅留言', en: 'Messages you send', tl: 'Mga mensaheng ipinadala mo', id: 'Pesan yang kamu kirim' },
  nosee1: { zh: '你喺邊度（冇定位）', en: 'Where you are (no location)', tl: 'Kung nasaan ka (walang lokasyon)', id: 'Lokasimu (tanpa lokasi)' },
  nosee2: { zh: '你幾時開 App、最後上線時間', en: 'When you open the app or were last online', tl: 'Kailan mo binuksan ang app o huling online', id: 'Kapan kamu buka aplikasi atau terakhir online' },
  nosee3: { zh: '做得幾快、任何評分或排名', en: 'How fast you work, any scores or rankings', tl: 'Gaano ka kabilis, anumang marka o ranggo', id: 'Seberapa cepat kerjamu, nilai atau peringkat' },
  switchRole: { zh: '切換角色（示範）', en: 'Switch role (demo)', tl: 'Palitan ang role (demo)', id: 'Ganti peran (demo)' },
  nowSlot: { zh: '而家', en: 'Now', tl: 'Ngayon', id: 'Sekarang' },
  unscheduled: { zh: '任何時間', en: 'Any time', tl: 'Kahit kailan', id: 'Kapan saja' },
  flexibleNote: { zh: '時間係大約，唔使跟到足分鐘 🙂', en: 'Times are approximate — no need to be exact 🙂', tl: 'Tinatayang oras lang — hindi kailangang eksakto 🙂', id: 'Waktu perkiraan — tidak harus tepat 🙂' },
  week: { zh: '今個星期', en: 'This week', tl: 'Ngayong linggo', id: 'Minggu ini' },
  rest: { zh: '休息日', en: 'Rest day', tl: 'Pahinga', id: 'Libur' },
  items: { zh: '{n} 樣', en: '{n} tasks', tl: '{n} gawain', id: '{n} tugas' },
  helloFrom: { zh: '{name} 加咗今日嘅事項', en: '{name} added today\'s tasks', tl: 'Nagdagdag si {name} ng gawain ngayon', id: '{name} menambah tugas hari ini' },
  dismiss: { zh: '知道', en: 'Got it', tl: 'Sige', id: 'Oke' },
  fontSize: { zh: '字體大小', en: 'Text size', tl: 'Laki ng teksto', id: 'Ukuran teks' },
  speak: { zh: '🔊 讀出嚟', en: '🔊 Read aloud', tl: '🔊 Basahin', id: '🔊 Bacakan' },
  // v1.1
  thankedYou: { zh: '{name} 多謝咗你 🙏', en: '{name} thanked you 🙏', tl: 'Nagpasalamat si {name} 🙏', id: '{name} berterima kasih 🙏' },
  waitingBanner: { zh: '等緊 {name} 回覆 · 你可以先做其他嘢', en: 'Waiting for {name} · You can do other things first', tl: 'Naghihintay kay {name} · Puwede ka munang gumawa ng iba', id: 'Menunggu {name} · Kerjakan yang lain dulu' },
  openWaiting: { zh: '你講咗：{reason}', en: 'You said: {reason}', tl: 'Sinabi mo: {reason}', id: 'Kamu bilang: {reason}' },
  whatsNewTitle: { zh: '自上一次打開', en: 'Since you last opened', tl: 'Mula nang huli mong buksan', id: 'Sejak terakhir dibuka' },
  whatsNewReply: { zh: '{n} 個新回覆', en: '{n} new replies', tl: '{n} bagong sagot', id: '{n} balasan baru' },
  whatsNewThanks: { zh: '{name} 多謝咗你 {n} 樣', en: '{name} thanked you for {n}', tl: 'Nagpasalamat si {name} sa {n}', id: '{name} berterima kasih untuk {n}' },
  whatsNewTasks: { zh: '今日有 {n} 樣新事項', en: '{n} new tasks today', tl: '{n} bagong gawain ngayon', id: '{n} tugas baru hari ini' },
  noteChipEmpty: { zh: '快用完咗', en: 'Almost empty', tl: 'Malapit na maubos', id: 'Hampir habis' },
  noteChipHelp: { zh: '需要你幫手', en: 'Need your help', tl: 'Kailangan ko ng tulong', id: 'Butuh bantuanmu' },
  noteChipUnsafe: { zh: '覺得唔安全', en: 'Does not feel safe', tl: 'Hindi ligtas', id: 'Tidak aman' },
  noteChipLater: { zh: '可唔可以遲啲？', en: 'Can this wait a bit?', tl: 'Pwede bang mamaya?', id: 'Boleh nanti?' },
  quickNotes: { zh: '快速留言（撳一下）', en: 'Quick notes (tap one)', tl: 'Mabilisang tala (i-tap)', id: 'Catatan cepat (ketuk)' },
  gotReply: { zh: '收到回覆', en: 'Got a reply', tl: 'May sagot', id: 'Ada balasan' },
  autoTranslated: { zh: '🌐 已自動翻譯', en: '🌐 Auto-translated', tl: '🌐 Awtomatikong isinalin', id: '🌐 Diterjemahkan otomatis' },
  partialTranslated: { zh: '🌐 部份翻譯（其餘顯示原文）', en: '🌐 Partly translated (rest in original)', tl: '🌐 Bahagyang isinalin (ang iba orihinal)', id: '🌐 Sebagian diterjemahkan (sisanya asli)' },
  showEmployerOriginal: { zh: '睇僱主原文', en: "Show employer's original", tl: 'Ipakita ang orihinal ng employer', id: 'Lihat teks asli majikan' },
  hideEmployerOriginal: { zh: '收埋原文', en: 'Hide original', tl: 'Itago ang orihinal', id: 'Sembunyikan asli' },
  speakReply: { zh: '🔊 讀出回覆', en: '🔊 Read reply aloud', tl: '🔊 Basahin ang sagot', id: '🔊 Bacakan balasan' },
  savedToast: { zh: '已儲存 ✓', en: 'Saved ✓', tl: 'Nai-save ✓', id: 'Tersimpan ✓' },
  // helper invite / join
  joinWithCode: { zh: '用邀請碼加入', en: 'Join with invite code', tl: 'Sumali gamit ang invite code', id: 'Masuk dengan kode undangan' },
  inviteCode: { zh: '邀請碼', en: 'Invite code', tl: 'Invite code', id: 'Kode undangan' },
  inviteCodeHint: { zh: '輸入僱主俾你嘅 6 位數字碼', en: 'Enter the 6-digit code from your employer', tl: 'Ilagay ang 6 na digit na code mula sa employer', id: 'Masukkan kode 6 digit dari majikanmu' },
  join: { zh: '加入', en: 'Join', tl: 'Sumali', id: 'Gabung' },
  inviteExpired: { zh: '呢個邀請碼或連結已過期。請僱主撳重新整理，再產生新嘅邀請。', en: 'This invite code or link has expired. Ask your employer to refresh and send a new one.', tl: 'Nag-expire na ang invite code o link. Hilingin sa employer na i-refresh at magpadala ng bago.', id: 'Kode atau tautan undangan sudah kedaluwarsa. Minta majikan menyegarkan dan mengirim yang baru.' },
  inviteInvalid: { zh: '呢個邀請碼或連結無效。可能已經重新整理，請向僱主索取而家有效嘅邀請。', en: 'This invite code or link is not valid. It may have been refreshed. Ask your employer for a current invite.', tl: 'Hindi valid ang invite code o link. Maaaring na-refresh na. Hilingin sa employer ang kasalukuyang invite.', id: 'Kode atau tautan undangan tidak valid. Mungkin sudah diperbarui. Minta undangan yang berlaku sekarang kepada majikan.' },
  backToSignIn: { zh: '返回登入頁', en: 'Back to sign in', tl: 'Bumalik sa pag-sign in', id: 'Kembali ke halaman masuk' },
  backToHelperToday: { zh: '返回今日清單', en: "Back to today's list", tl: 'Bumalik sa listahan ngayon', id: 'Kembali ke daftar hari ini' },
  chooseLangSub: { zh: '揀好之後會去今日清單。之後都可以喺「我的」再改語言。', en: "You'll go to today's list next. You can change language later in Me.", tl: 'Pupunta ka sa listahan ngayon. Puwede mo pang palitan ang wika sa Me.', id: 'Kamu akan ke daftar hari ini. Bahasa bisa diganti nanti di Saya.' },
  continueToToday: { zh: '進入今日清單', en: "Go to today's list", tl: 'Pumunta sa listahan ngayon', id: 'Ke daftar hari ini' },
  signOut: { zh: '登出', en: 'Sign out', tl: 'Mag-sign out', id: 'Keluar' },
  signedInAs: { zh: '已登入：{name}', en: 'Signed in as {name}', tl: 'Naka-sign in bilang {name}', id: 'Masuk sebagai {name}' },
  helperJoined: { zh: '已用邀請加入呢個家庭', en: 'Joined this household with an invite', tl: 'Sumali sa sambahayan gamit ang invite', id: 'Bergabung ke rumah ini dengan undangan' },
  inviteRateLimited: { zh: '試得太多次，請稍後再試。', en: 'Too many attempts. Please wait and try again.', tl: 'Masyadong madaming subok. Maghintay at subukan ulit.', id: 'Terlalu banyak percobaan. Tunggu sebentar dan coba lagi.' },
  inviteNetwork: { zh: '連唔到伺服器，請檢查網絡後再試。', en: 'Cannot reach the server. Check your connection and try again.', tl: 'Hindi maabot ang server. Tingnan ang koneksyon at subukan ulit.', id: 'Tidak dapat terhubung ke server. Periksa jaringan dan coba lagi.' },
  inviteChecking: { zh: '正在核對邀請…', en: 'Checking invite…', tl: 'Tinitingnan ang invite…', id: 'Memeriksa undangan…' },
}





export const STATUS: Record<TaskStatus, { icon: string; cls: string; label: Record<Lang, string> }> = {
  todo: { icon: '○', cls: 'bg-raised text-soft border-hairline', label: { zh: '未開始', en: 'Not started', tl: 'Hindi pa nasisimulan', id: 'Belum mulai' } },
  doing: { icon: '◐', cls: 'bg-raised text-ink border-ink', label: { zh: '進行中', en: 'Doing', tl: 'Ginagawa', id: 'Sedang dikerjakan' } },
  done: { icon: '✓', cls: 'bg-raised text-ink border-hairline', label: { zh: '做好咗', en: 'Done', tl: 'Tapos na', id: 'Selesai' } },
  problem: { icon: '❗', cls: 'bg-raised text-danger border-danger', label: { zh: '有問題', en: 'Problem', tl: 'May problema', id: 'Ada masalah' } },
  skipped: { icon: '⏭', cls: 'bg-paper text-soft border-hairline', label: { zh: '今日唔使做', en: 'Not needed today', tl: 'Hindi na kailangan ngayon', id: 'Tidak perlu hari ini' } },
}

export const REASONS: Record<ProblemReason, { icon: string; label: Record<Lang, string> }> = {
  supplies: { icon: '🧴', label: { zh: '缺少用品', en: 'Missing supplies', tl: 'Kulang ang gamit', id: 'Perlengkapan kurang' } },
  unclear: { icon: '❓', label: { zh: '唔明點做', en: "Don't understand", tl: 'Hindi ko maintindihan', id: 'Tidak mengerti' } },
  time: { icon: '⏰', label: { zh: '時間唔夠', en: 'Not enough time', tl: 'Kulang ang oras', id: 'Waktu tidak cukup' } },
  cannot: { icon: '🚫', label: { zh: '做唔到／唔安全', en: "Can't do / not safe", tl: 'Hindi kaya / delikado', id: 'Tidak bisa / tidak aman' } },
  unwell: { icon: '🤒', label: { zh: '身體唔舒服', en: 'Not feeling well', tl: 'Masama ang pakiramdam', id: 'Tidak enak badan' } },
  broken: { icon: '🔧', label: { zh: '嘢壞咗', en: 'Something is broken', tl: 'May sira', id: 'Ada yang rusak' } },
  other: { icon: '💬', label: { zh: '其他', en: 'Other', tl: 'Iba pa', id: 'Lainnya' } },
}

export const QUICK_REPLIES: Record<QuickReplyKey, { action?: 'skip' | 'move'; label: Record<Lang, string> }> = {
  skip: { action: 'skip', label: { zh: 'OK 唔緊要，跳過先 👍', en: "OK, no problem — skip it for now 👍", tl: 'OK lang, laktawan muna 👍', id: 'Tidak apa-apa, lewati dulu 👍' } },
  buy: { label: { zh: '我買返 🛒', en: "I'll buy more 🛒", tl: 'Bibili ako 🛒', id: 'Saya akan beli 🛒' } },
  demo: { label: { zh: '我遲啲示範俾你睇 🎥', en: "I'll show you later 🎥", tl: 'Ipapakita ko mamaya 🎥', id: 'Nanti saya tunjukkan 🎥' } },
  tomorrow: { action: 'move', label: { zh: '改聽日做 📅', en: 'Do it tomorrow instead 📅', tl: 'Bukas na lang 📅', id: 'Besok saja 📅' } },
  thanks: { label: { zh: '多謝你話我知 🙏', en: 'Thanks for telling me 🙏', tl: 'Salamat sa pagsabi 🙏', id: 'Terima kasih sudah memberi tahu 🙏' } },
}

export const DAYPART: Record<'am' | 'pm' | 'eve', Record<Lang, string>> = {
  am: { zh: '上午', en: 'Morning', tl: 'Umaga', id: 'Pagi' },
  pm: { zh: '下午', en: 'Afternoon', tl: 'Hapon', id: 'Siang' },
  eve: { zh: '傍晚', en: 'Evening', tl: 'Gabi', id: 'Sore' },
}

export function t(key: keyof typeof S | string, lang: Lang, vars?: Record<string, string | number>): string {
  const entry = S[key]
  let s = entry ? entry[lang] ?? entry.zh : key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

const TTS_LANG: Record<Lang, string> = { zh: 'zh-HK', en: 'en-US', tl: 'fil-PH', id: 'id-ID' }
export function canSpeak(lang: Lang): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
  // Always allow the button when TTS exists — browser may fall back to a default voice.
  void lang
  return true
}
export function speak(text: string, lang: Lang) {
  if (!('speechSynthesis' in window) || !text.trim()) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = TTS_LANG[lang]
  const voices = window.speechSynthesis.getVoices()
  const prefix = TTS_LANG[lang].slice(0, 2).toLowerCase()
  const prefer = voices.find((v) => v.lang.toLowerCase().startsWith(TTS_LANG[lang].toLowerCase()))
    ?? voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
  if (prefer) u.voice = prefer
  window.speechSynthesis.speak(u)
}
