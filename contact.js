(() => {
  const dialog = document.getElementById('contact')
  const button = dialog.querySelector('.phone button')
  const status = dialog.querySelector('[role=status]')
  const en = document.documentElement.lang === 'en'
  let timer
  button.onclick = async () => {
    const phone = dialog.querySelector('a')
    try {
      await navigator.clipboard.writeText(phone.getAttribute('href').slice(4))
      status.textContent = en ? 'Copied' : '已复制'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(phone)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      status.textContent = en ? 'Copy the selected number' : '请复制选中的号码'
    }
    clearTimeout(timer)
    timer = setTimeout(() => status.textContent = '', 1800)
  }
  dialog.onclose = () => {
    clearTimeout(timer)
    status.textContent = ''
  }
})()
