/* 오류 문구의 출처 구분 — Gen NX(MAPI) 응답 문구는 외부 문자열이라 화면에 넣을 때 이스케이프,
   앱이 던진 오류는 i18n 문구(일부는 의도적 HTML, 예: e_notconn 안내)라 그대로 표시 */
import { escapeHtml } from '../i18n'

/** Gen NX(MAPI) 가 돌려준 오류 — message 는 서버 문구 원문 */
export class MapiError extends Error {
  override name = 'MapiError'
}

/** 채팅·로그에 넣을 오류 HTML — 서버 문구·알 수 없는 값은 이스케이프, 앱 오류는 그대로 */
export function errHtml(e: unknown): string {
  if (e instanceof MapiError) return escapeHtml(e.message)
  if (e instanceof Error) return e.message
  return escapeHtml(String(e))
}
