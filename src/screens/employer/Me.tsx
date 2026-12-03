import { useAuth } from '../../AuthProvider'
import { useStore } from '../../store'
import { Button, Card } from '../../components/ui'
import { LANGS } from '../../i18n'
import { go } from '../../router'

export function EmployerMe() {
  const { data, employer, helper, setRole, resetDemo } = useStore()
  const { account, signOut } = useAuth()
  const helperLang = LANGS.find((l) => l.code === helper.uiLang)
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-2xl font-bold">我的</h1>
      <Card className="p-5 flex items-center gap-4">
        <span className="text-5xl">{employer.avatar}</span>
        <div>
          <div className="text-xl font-bold">{employer.name}</div>
          <div className="text-sm text-soft">僱主 · {data.household.name} · 介面：繁體中文</div>
          {account && <div className="text-sm text-soft mt-1">已登入：{account.email}</div>}
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-lg">工人姐姐</h2>
        <div className="flex items-center gap-4">
          <span className="text-4xl">{helper.avatar}</span>
          <div className="flex-1">
            <div className="font-semibold">{helper.name}</div>
            <div className="text-sm text-soft">
              佢揀咗嘅語言：{helperLang?.flag} {helperLang?.native}（由佢自己設定）
            </div>
          </div>
        </div>
        <div className="rounded-[2px] bg-paper p-3 text-sm border border-hairline">
          邀請碼（示範）：<span className="font-mono font-bold tracking-widest text-lg">482 913</span>
          <div className="text-xs text-soft mt-1">正式版：姐姐用邀請連結或 6 位碼加入，唔使電郵。</div>
        </div>
      </Card>

      <Card className="p-5 space-y-2">
        <h2 className="font-semibold text-lg">溝通，唔係監控</h2>
        <ul className="text-sm text-soft space-y-1 list-disc pl-5">
          <li>唔收集位置、唔記錄幾時開 App、唔顯示「最後上線」。</li>
          <li>完成時間只顯示「上午／下午／傍晚」，唔計速度、唔評分、唔排名。</li>
          <li>{helper.name} 可以隨時按「🙋 有問題」話你知，唔使驚。</li>
          <li>相片永遠係自願附加，唔會要求完成證據。</li>
        </ul>
        <p className="text-xs text-soft">{helper.name} 喺佢嘅「我的」頁亦睇到同一份清單（佢嘅語言）。</p>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold text-lg">示範設定</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setRole(null)
              go('/')
            }}
          >
            🔄 切換角色
          </Button>
          <Button variant="danger" onClick={() => confirm('重設示範資料？任務同時間表嘅改動會清除，帳戶唔會刪除。') && resetDemo()}>
            重設示範資料
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setRole(null)
              signOut()
              go('/')
            }}
          >
            登出
          </Button>
        </div>
        <p className="text-xs text-soft">示範資料同帳戶都只存喺呢部裝置嘅瀏覽器（localStorage）。重設示範資料唔會刪除帳戶。</p>
      </Card>
    </div>
  )
}
