// 文章目录：标出正在读的章节。切页会换掉正文，所以每次都从页面里现找。
(() => {
  const mark = () => {
    const links = document.querySelectorAll('.essay-toc a, .essay-jump a')
    if (!links.length) return
    const edge = Math.max(130, Math.min(innerHeight * .34, 360))
    let current = null
    for (const h of document.querySelectorAll('#essay h2[id]')) {
      if (h.getBoundingClientRect().top <= edge) current = h.id
    }
    for (const a of links) {
      if (a.hash === '#' + current) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    }
  }
  for (const type of ['scroll', 'resize', 'pageshow', 'hashchange', 'popstate']) addEventListener(type, mark, { passive: true })
  mark()
  const close = () => {
    const menu = document.querySelector('.essay-jump[open]')
    if (menu) menu.open = false
    return menu
  }
  document.addEventListener('click', e => {
    if (!e.target.closest?.('.essay-jump') || e.target.closest('.essay-jump a')) close()
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close()?.querySelector('summary').focus()
  })
})()
