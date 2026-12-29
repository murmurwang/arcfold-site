// 站内切页：提前取好同语言的几页，点击时只换正文，不再等网络。
// 取不到或不适用时，都退回浏览器原本的跳转。
(() => {
  if (location.protocol === 'file:') return
  const key = url => url.pathname.replace(/\/$/, '/index.html')
  const links = () => [...document.querySelectorAll('header .logo, header nav a, header .lang a')]
  const pages = new Map()
  const kept = [] // 留住引用，图片才不会被浏览器清出内存
  const scrolls = new Map()
  let shown = key(location)
  let turn = 0
  let entry = history.state?.entry ?? 0
  let last = entry

  const parse = html => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    if (!doc.querySelector('main') || !doc.querySelector('header nav')) throw new Error('not a site page')
    return doc
  }
  const get = path => {
    if (!pages.has(path)) {
      const page = fetch(path).then(r => {
        if (!r.ok) throw new Error(r.status)
        return r.text()
      }).then(parse)
      page.catch(() => pages.delete(path))
      pages.set(path, page)
    }
    return pages.get(path)
  }
  const warm = async () => {
    const docs = await Promise.allSettled(tabs.map(get))
    if (navigator.connection?.saveData) return
    // 先取每页第一张图，再取其余的
    const lists = docs.filter(d => d.value).map(d => [...d.value.querySelectorAll('main img')])
    for (const batch of [lists.flatMap(l => l.slice(0, 1)), lists.flatMap(l => l.slice(1))]) {
      await Promise.allSettled(batch.map(img => {
        const copy = new Image()
        copy.fetchPriority = 'low'
        copy.src = img.getAttribute('src')
        kept.push(copy)
        return copy.decode()
      }))
    }
  }

  const mark = path => {
    for (const a of document.querySelectorAll('header nav a')) {
      if (key(a) === path) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    }
  }
  const show = (doc, path) => {
    document.querySelector('main').replaceWith(document.importNode(doc.querySelector('main'), true))
    document.title = doc.title
    for (const meta of document.querySelectorAll('meta[name=description], meta[property]')) {
      const name = meta.getAttribute('name') ? 'name' : 'property'
      const next = doc.querySelector(`meta[${name}="${meta.getAttribute(name)}"]`)
      if (next) meta.content = next.content
    }
    const next = doc.querySelectorAll('header .lang a')
    document.querySelectorAll('header .lang a').forEach((a, i) => a.setAttribute('href', next[i].getAttribute('href')))
    mark(path)
    syncLang()
    shown = path
  }
  const place = y => {
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)))
    if (y === undefined && target) target.scrollIntoView({ behavior: 'instant' })
    else scrollTo({ top: y ?? 0, behavior: 'instant' })
  }

  const tabs = [...new Set([...document.querySelectorAll('header nav a')].map(key))]
  const start = () => { pages.size || warm() }
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true })
  else start()

  history.replaceState({ ...history.state, entry }, '')
  addEventListener('scroll', () => scrolls.set(entry, scrollY), { passive: true })

  document.addEventListener('click', async e => {
    const a = e.target.closest?.('a[href]')
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (a.target || a.hasAttribute('download') || a.origin !== location.origin) return
    const path = key(a)
    if (!tabs.includes(path) || (path === shown && a.hash)) return
    // 本机的批注窗口按整页载入来认页面，那里保持原来的跳转
    if ([...document.querySelectorAll('head style')].some(s => s.textContent.includes('data-af-line'))) return
    e.preventDefault()
    const url = a.href
    const mine = ++turn
    if (path === shown) { scrollTo({ top: 0, behavior: 'instant' }); return }
    mark(path)
    try {
      const doc = await get(path)
      if (mine !== turn) return
      scrolls.set(entry, scrollY)
      entry = ++last
      history.pushState({ entry }, '', url)
      show(doc, path)
      place()
    } catch {
      if (mine === turn) location.href = url
    }
  })

  addEventListener('popstate', async () => {
    const mine = ++turn
    const path = key(location)
    const from = history.state?.entry
    if (path === shown) { mark(path); entry = from ?? entry; return }
    try {
      const doc = await get(path)
      if (mine !== turn) return
      entry = from ?? ++last
      const y = scrolls.get(entry)
      show(doc, path)
      place(y)
    } catch {
      if (mine === turn) location.reload()
    }
  })
})()
