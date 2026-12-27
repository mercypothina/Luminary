// ── THEME TOGGLE (light gallery wall / dark cinematic) ──
const root = document.documentElement
const themeBtn = document.createElement('button')
themeBtn.className = 'theme-toggle'
function paintThemeBtn() { themeBtn.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode' }
themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('theme', root.dataset.theme) } catch (e) {}
    paintThemeBtn()
})
paintThemeBtn()
document.getElementById('navLinks').insertBefore(themeBtn, document.querySelector('.admin-link'))

// ── AI CHAT WIDGET ──
const fab = document.createElement('button')
fab.className = 'chat-fab'
fab.textContent = 'Ask about commissions'
const panel = document.createElement('div')
panel.className = 'chat-panel'
panel.innerHTML = `
    <div class="chat-head"><span>Luminary assistant</span><button aria-label="Close chat">&times;</button></div>
    <div class="chat-log" aria-live="polite"></div>
    <form class="chat-form"><input type="text" maxlength="500" placeholder="Ask about prices, time, sizes..." required><button type="submit">Send</button></form>`
document.body.append(fab, panel)

const log = panel.querySelector('.chat-log')
const chatForm = panel.querySelector('.chat-form')
const chatInput = chatForm.querySelector('input')
const chatHistory = []

function addMsg(text, who) {
    const el = document.createElement('div')
    el.className = 'chat-msg ' + who
    el.textContent = text
    log.appendChild(el)
    log.scrollTop = log.scrollHeight
    return el
}
addMsg('Hi! Ask me about prices, timelines or how commissions work.', 'bot')

fab.addEventListener('click', () => { panel.classList.toggle('open'); if (panel.classList.contains('open')) chatInput.focus() })
panel.querySelector('.chat-head button').addEventListener('click', () => panel.classList.remove('open'))

chatForm.addEventListener('submit', async e => {
    e.preventDefault()
    const text = chatInput.value.trim()
    if (!text) return
    chatInput.value = ''
    addMsg(text, 'me')
    chatHistory.push({ role: 'user', content: text })
    const typing = addMsg('Typing...', 'bot')
    try {
        const res = await fetch('/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: chatHistory })
        })
        const result = await res.json()
        if (!res.ok || !result.success) throw new Error(result.message || 'Something went wrong')
        typing.textContent = result.reply
        chatHistory.push({ role: 'assistant', content: result.reply })
    } catch (err) {
        typing.textContent = err.message + ' You can also email pothinamercy@gmail.com.'
        chatHistory.pop()
    }
    log.scrollTop = log.scrollHeight
})

// ── AI COMMISSION HELPER ──
const helperBtn = document.getElementById('helperBtn')
const helperResult = document.getElementById('helperResult')

function el(tag, text, cls) {
    const n = document.createElement(tag)
    if (text) n.textContent = text
    if (cls) n.className = cls
    return n
}

helperBtn.addEventListener('click', async () => {
    const idea = document.getElementById('helperIdea').value.trim()
    helperResult.replaceChildren()
    if (idea.length < 10) { helperResult.append(el('p', 'Describe your idea in a sentence or two first.', 'helper-note')); return }
    helperBtn.disabled = true
    helperBtn.textContent = 'Working on it...'
    try {
        const res = await fetch('/ai/commission-helper', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idea })
        })
        const result = await res.json()
        if (!res.ok || !result.success) throw new Error(result.message || 'Something went wrong')
        const d = result.data
        const card = el('div', '', 'helper-card')
        card.append(
            el('h3', d.type + ', size ' + d.size),
            el('p', d.brief),
            el('div', 'Rs ' + d.priceLow + ' to Rs ' + d.priceHigh, 'helper-price')
        )
        if (d.questions.length) {
            card.append(el('p', 'Mercy may ask you:'))
            const ul = el('ul')
            d.questions.forEach(q => ul.append(el('li', q)))
            card.append(ul)
        }
        card.append(el('p', 'This is an estimate. Mercy confirms the final price after seeing your request.', 'helper-note'))
        const use = el('button', 'Send this as my request', 'btn btn-primary')
        use.addEventListener('click', () => {
            document.getElementById('typeInput').value = d.type
            document.getElementById('messageInput').value = d.brief + '\n\nEstimate from the planner: Rs ' + d.priceLow + ' to Rs ' + d.priceHigh + ', size ' + d.size + '.'
            document.getElementById('contact').scrollIntoView({ behavior: 'smooth' })
        })
        card.append(use)
        helperResult.append(card)
    } catch (err) {
        helperResult.append(el('p', err.message, 'helper-note'))
    } finally {
        helperBtn.disabled = false
        helperBtn.textContent = 'Get my brief and estimate'
    }
})
