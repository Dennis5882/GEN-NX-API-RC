/* Gen NX 2027 대응 규칙 고정 — 벽 모델은 Story Data 필수, 오류 문구 출처별 이스케이프 */
import { describe, it, expect } from 'vitest'
import * as RC from '../src/engine/index.ts'
import { S } from '../src/state/store.ts'
import { editorToSpec, initEditor } from '../src/agent/editor.ts'
import { MapiError, errHtml } from '../src/mapi/errors.ts'

S.lang = 'ko'
const base = { ...RC.DEFAULT_SPEC, code: 'KR', buildings: 1, stories: 5, storyData: false }

describe('편집 카드 → 스펙: 벽이 있으면 Story Data 켬', () => {
  it('벽 없음 + 끔 → 끔 유지', () => {
    const st = initEditor(base)
    expect(st.storyData).toBe(false)
    expect(editorToSpec({ ...st, storyData: false }, base).storyData).toBe(false)
  })
  it('코어 켬 + 끔 → 켬', () => {
    const st = initEditor(base)
    expect(editorToSpec({ ...st, storyData: false, core: { ...st.core, on: true } }, base).storyData).toBe(true)
  })
  it('내력벽 켬 + 끔 → 켬', () => {
    const st = initEditor(base)
    expect(editorToSpec({ ...st, storyData: false, bearing: { ...st.bearing, on: true } }, base).storyData).toBe(true)
  })
  it('벽을 다시 끄면 사용자가 고른 값(끔)으로 돌아감', () => {
    const st = initEditor(base)
    const on = { ...st, storyData: false, core: { ...st.core, on: true } }
    expect(editorToSpec({ ...on, core: { ...on.core, on: false } }, base).storyData).toBe(false)
  })
})

describe('오류 문구 출처별 표시', () => {
  it('Gen(MAPI) 오류는 이스케이프', () => {
    expect(errHtml(new MapiError('Wrong <Field> & "x"'))).toBe('Wrong &lt;Field&gt; &amp; "x"')   // 본문 텍스트용 — 따옴표는 바꾸지 않음
  })
  it('앱 오류(i18n HTML 안내)는 그대로', () => {
    expect(errHtml(new Error('연결 안 됨<br><b>⚙</b>'))).toBe('연결 안 됨<br><b>⚙</b>')
  })
  it('Error 가 아닌 값은 문자열로 이스케이프', () => {
    expect(errHtml('<x>')).toBe('&lt;x&gt;')
  })
})
