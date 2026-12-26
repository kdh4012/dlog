import type { ResumeItemRequest } from '../api/types'

/**
 * 한 번에 붙여넣기 형식
 *   ## 구분          → 이후 항목의 구분
 *   항목: 값         → 한 줄 항목 (첫 번째 ':' 기준)
 *   ### 항목         → 다음 '##' / '###' 전까지 여러 줄 값
 */
export function parseBulk(text: string): ResumeItemRequest[] {
  const items: ResumeItemRequest[] = []
  let section = '기타'
  let multi: { label: string; lines: string[] } | null = null

  const flush = () => {
    if (multi) items.push({ section, label: multi.label, value: multi.lines.join('\n').trim() })
    multi = null
  }

  for (const line of text.split(/\r?\n/)) {
    const h3 = line.match(/^###\s+(.+)$/)
    const h2 = line.match(/^##\s+(.+)$/)
    if (h3) {
      flush()
      multi = { label: h3[1].trim(), lines: [] }
    } else if (h2) {
      flush()
      section = h2[1].trim()
    } else if (multi) {
      multi.lines.push(line)
    } else if (line.trim()) {
      const idx = line.indexOf(':')
      if (idx > 0) items.push({ section, label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() })
      else items.push({ section, label: line.trim(), value: '' })
    }
  }
  flush()
  return items
}
