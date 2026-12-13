import { uiClass } from '@/styles/component-classes'
/* 앱 셸 — 기존 레이아웃·상태 클래스 계약을 Tailwind 유틸리티로 유지. */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Chat } from './components/Chat'
import { Drawers, type DrawerId } from './components/Drawers'
import { Guide } from './components/Guide'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { LogPanel, ModelPanel, ResultsPanel } from './components/Panels'
import { View3D, onView3DTab } from './components/View3D'
import { StageBar } from './components/StageBar'
import { htmlLang, t, type I18nKey } from './i18n'
import { useStore, type PanelId } from './state/store'
import { addMsg, tab } from './state/ui'
import { Tabs, TabsList, TabsTrigger, TabsContent } from './components/ui/tabs'

const TABS: { id: PanelId; key: I18nKey }[] = [
  { id: 'logP', key: 'tab_log' },
  { id: 'modelP', key: 'tab_model' },
  { id: 'viewP', key: 'tab_3d' },
  { id: 'resP', key: 'tab_res' },
]

/* 휴대폰 폭에서만 쓰는 짧은 탭 이름 */
const SHORT: Partial<Record<PanelId, I18nKey>> = { modelP: 'tab_model_s', viewP: 'tab_3d_s' }

let greeted = false

/* 채팅|우측 패널 분할 비율(%) — 드래그로 조절, 더블클릭 = 기본값. 뷰어별 편의라 localStorage(실패해도 기본값) */
const SPLIT_DEF = 49, SPLIT_MIN = 25, SPLIT_MAX = 75
function readSplit(): number {
  try { const v = parseFloat(localStorage.getItem('nx_split') || ''); return v >= SPLIT_MIN && v <= SPLIT_MAX ? v : SPLIT_DEF } catch { return SPLIT_DEF }
}
function saveSplit(v: number) { try { localStorage.setItem('nx_split', String(v)) } catch { /* 무시 */ } }

export function App() {
  const s = useStore()
  const [drawer, setDrawer] = useState<DrawerId>(null)
  // 패드 가로(≤1100px)는 메뉴·채팅·패널 3단이 비좁음 → 메뉴를 접은 채로 시작(버튼으로 펼침)
  const [guideCollapsed, setGuideCollapsed] = useState(() => typeof matchMedia === 'function' && matchMedia('(max-width: 1100px)').matches)
  // 휴대폰(≤640px): 대화·작업 화면을 위아래로 쪼개지 않고 하단 전환 버튼으로 한 화면씩
  const [mv, setMv] = useState<'chat' | 'work'>('chat')
  const [mvDot, setMvDot] = useState(false)
  const panelSeen = useRef(s.panel)
  const [split, setSplit] = useState(readSplit)
  const [dragging, setDragging] = useState(false)
  const mainRef = useRef<HTMLElement>(null)

  const onSplitDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
  }
  const onSplitMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!dragging || !mainRef.current) return
    const r = mainRef.current.getBoundingClientRect()
    setSplit(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, ((e.clientX - r.left) / r.width) * 100)))
  }
  const onSplitUp = () => {
    if (!dragging) return
    setDragging(false)
    saveSplit(split)
    window.dispatchEvent(new Event('resize'))   // Plotly(responsive) 3D 뷰 재배치
  }
  const resetSplit = () => { setSplit(SPLIT_DEF); saveSplit(SPLIT_DEF); requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))) }

  useEffect(() => {
    document.documentElement.lang = htmlLang(s.lang)
    document.title = t('meta_title')   // 탭 제목도 현재 언어 (공유 미리보기는 빌드 시 정적 메타)
    if (!greeted) { greeted = true; addMsg('bot', t('welcome')) }   // StrictMode 이중 실행 방지
  }, [s.lang])

  // 대화 화면을 보는 동안 작업 패널이 바뀌면(3D 미리보기·결과 등) 전환 버튼에 표시
  useEffect(() => {
    if (panelSeen.current === s.panel) return
    panelSeen.current = s.panel
    if (mv === 'chat') setMvDot(true)
  }, [s.panel, mv])
  const showMv = (v: 'chat' | 'work') => {
    setMv(v)
    if (v === 'work') { setMvDot(false); requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))) }   // Plotly 3D 재배치
  }

  const toggleGuide = () => setGuideCollapsed(c => !c)

  return (
    <>
      <Header onOpenMapi={() => setDrawer('mapi')} onOpenLlm={() => setDrawer('llm')} />
      <main ref={mainRef} className={uiClass(`mv-${mv}${dragging ? ' splitting' : ''}`)} style={{ ['--split' as any]: `${split}%` }}>
        <section className={uiClass("chat")}>
          <Guide collapsed={guideCollapsed} onToggle={toggleGuide} />
          <Chat guideCollapsed={guideCollapsed} onOpenGuide={toggleGuide} />
        </section>
        <div className={uiClass("splitter")} title={t('split_tip')} onPointerDown={onSplitDown} onPointerMove={onSplitMove}
          onPointerUp={onSplitUp} onPointerCancel={onSplitUp} onDoubleClick={resetSplit} />
        <Tabs plain asChild value={s.panel} onValueChange={value => { tab(value as PanelId); if (value === 'viewP') onView3DTab() }}><section className={uiClass("right")}>
          <StageBar />
          <TabsList plain asChild><div className={uiClass("tabbar")}>
            {TABS.map(tb => (
              <TabsTrigger plain value={tb.id} aria-controls={tb.id} aria-label={SHORT[tb.id] ? t(tb.key) : undefined} key={tb.id} className={uiClass(`tab${s.panel === tb.id ? ' on' : ''}`)}>
                {SHORT[tb.id] ? <><span className={uiClass("max-[640px]:hidden")}>{t(tb.key)}</span><span className={uiClass("hidden max-[640px]:inline")}>{t(SHORT[tb.id]!)}</span></> : t(tb.key)}
              </TabsTrigger>
            ))}
          </div></TabsList>
          <TabsContent plain forceMount asChild value="logP"><div id="logP" className={uiClass(`panel${s.panel === 'logP' ? ' on' : ''}`, "logP")}><LogPanel /></div></TabsContent>
          <TabsContent plain forceMount asChild value="modelP"><div id="modelP" className={uiClass(`panel${s.panel === 'modelP' ? ' on' : ''}`, "modelP")}><ModelPanel /></div></TabsContent>
          <TabsContent plain forceMount asChild value="viewP"><div id="viewP" className={uiClass(`panel${s.panel === 'viewP' ? ' on' : ''}`, "viewP")}><View3D /></div></TabsContent>
          <TabsContent plain forceMount asChild value="resP"><div id="resP" className={uiClass(`panel${s.panel === 'resP' ? ' on' : ''}`, "resP")}><ResultsPanel /></div></TabsContent>
        </section></Tabs>
      </main>
      <nav className={uiClass("hidden max-[640px]:flex shrink-0 border-t border-border bg-card")} aria-label={t('mv_nav')}>
        {(['chat', 'work'] as const).map(v => (
          <button key={v} type="button" aria-pressed={mv === v} onClick={() => showMv(v)}
            className={uiClass(`relative flex-1 cursor-pointer border-0 border-t-2 bg-transparent py-[10px] text-[.82rem] font-semibold [font-family:inherit] ${mv === v ? 'border-t-primary text-[var(--txt-hi)]' : 'border-t-transparent text-muted-foreground'}`)}>
            {t(v === 'chat' ? 'mv_chat' : 'mv_work')}
            {v === 'work' && mvDot && <span className={uiClass("absolute top-[9px] ml-[5px] size-[7px] rounded-full bg-primary")} aria-label={t('mv_new')} />}
          </button>
        ))}
      </nav>
      <Footer />
      <Drawers open={drawer} onClose={() => setDrawer(null)} />
    </>
  )
}
