// ── Tin nhắn ──
'use strict';

const Chat = {
  all() { if (!S.chats) { S.chats = DEFAULT_CHATS(); save(); } return S.chats; },
  thread(id) { const a = this.all(); return a[id] || (a[id] = []); },
  view: null,        // hàm vẽ lại khi đang mở đúng cuộc trò chuyện
  openId: null,
  unread() { return Object.keys(this.all()).reduce((n, id) => n + this.all()[id].filter((m) => !m.me && m.unread).length, 0); },

  receive(id, text) {
    const c = findContact(id); if (!c) return;
    this.thread(id).push({ me: false, t: text, at: Date.now(), unread: this.openId !== id });
    save();
    if (this.openId === id && this.view) { this.view(); Snd.pop(); }
    else Banner.show({ icon: '💬', app: L('Tin nhắn', 'Messages'), title: tx(c.name), text, onTap: () => Phone.openApp('messages', { cid: id }) });
    Home.badges();
  },

  reply(id, text) {
    const c = findContact(id);
    const f = ' ' + fold(text).replace(/[^a-z0-9 ]/g, ' ') + ' ';
    const Me = tx(c && c.me) || L('mình', 'me');
    let pool;
    if (text === '📷') { const r = rand(L(['Ảnh đẹp quá! 😍', 'Ôi, con chụp giỏi thế! 📸', 'Dễ thương quá đi! 🥰'], ['What a lovely photo! 😍', 'Great picture! 📸', 'So cute! 🥰'])); return r; }
    const hit = REPLIES.find((r) => r.k.some((k) => f.includes(' ' + k.trim() + ' ')));
    if (hit) pool = hit[S.lang];
    else if (/\?\s*$/.test(text)) pool = REPLY_Q[S.lang];
    else if (!/\p{L}/u.test(text)) { const em = text.match(/\p{Extended_Pictographic}/gu) || ['❤️']; return em.concat(['❤️', '😘']).slice(0, 3).join(''); }
    else pool = REPLY_ANY[S.lang];
    const r = rand(pool);
    return r.replace(/\{Me\}/g, Me.charAt(0).toUpperCase() + Me.slice(1)).replace(/\{me\}/g, Me);
  },
};

registerApp('messages', {
  name: { vi: 'Tin nhắn', en: 'Messages' }, icon: '💬', bg: 'linear-gradient(#67f07f,#11c235)',
  open(root, arg) {
    let typingT = 0;
    function list() {
      Chat.openId = null; Chat.view = null; KB.hide();
      Phone.setBack(null);
      root.innerHTML = '';
      const compose = tap(h('button.nav-btn.plus', '✎'), () => pickContact());
      root.append(navBar({ title: L('Tin nhắn', 'Messages'), large: true, right: compose }));
      const box = h('div.list');
      const items = contacts().map((c) => ({ c, msgs: Chat.thread(c.id) })).filter((x) => x.msgs.length)
        .sort((a, b) => b.msgs[b.msgs.length - 1].at - a.msgs[a.msgs.length - 1].at);
      items.forEach(({ c, msgs }) => {
        const last = msgs[msgs.length - 1];
        const unread = msgs.some((m) => !m.me && m.unread);
        const d = new Date(last.at);
        const when = new Date().toDateString() === d.toDateString() ? fmtTime(d) : d.getDate() + '/' + (d.getMonth() + 1);
        box.appendChild(tap(h('div.row.msg-row', h('i.dot' + (unread ? '.on' : '')), avatar(c, 46),
          h('div.row-main', h('div.row-top', h('b.row-title', tx(c.name)), h('span.row-when', when + ' ›')), h('div.row-sub.two', (last.me ? L('Bạn: ', 'You: ') : '') + (last.img ? '📷 ' + L('Ảnh', 'Photo') : tx(last.t))))), () => { Snd.click(); thread(c.id); }));
      });
      if (!items.length) box.appendChild(h('div.empty', L('Chưa có tin nhắn', 'No messages')));
      root.append(h('div.scroll', box));
    }

    function pickContact() {
      root.innerHTML = '';
      Phone.setBack(list);
      root.append(navBar({ title: L('Tin nhắn mới', 'New Message'), back: list, backLabel: L('Huỷ', 'Cancel') }));
      const box = h('div.list');
      box.appendChild(h('div.list-head', L('Gửi đến:', 'To:')));
      contacts().forEach((c) => box.appendChild(tap(h('div.row', avatar(c, 40), h('div.row-main', h('div.row-title', tx(c.name)), h('div.row-sub', c.num))), () => thread(c.id))));
      root.append(h('div.scroll', box));
    }

    function thread(id) {
      const c = findContact(id); if (!c) return list();
      Chat.openId = id;
      Phone.setBack(list);
      root.innerHTML = '';
      Chat.thread(id).forEach((m) => { delete m.unread; });
      save(); Home.badges();
      const call = tap(h('button.nav-btn', '📞'), () => Call.dial(c.num));
      const vid = tap(h('button.nav-btn', '📹'), () => Call.dial(c.num, { video: true }));
      const head = h('div.chat-head', tap(h('button.nav-back', '‹'), () => { Snd.click(); list(); }), h('div.chat-who', avatar(c, 40), h('small', tx(c.name) + ' ›')), h('div.chat-acts', vid, call));
      const msgs = h('div.chat-msgs');
      const typing = h('div.bubble.them.typing.hidden', h('i'), h('i'), h('i'));
      const draw = () => {
        msgs.innerHTML = '';
        let lastDay = '';
        Chat.thread(id).forEach((m) => {
          const d = new Date(m.at), day = d.toDateString();
          if (day !== lastDay) { lastDay = day; msgs.appendChild(h('div.chat-day', (day === new Date().toDateString() ? L('Hôm nay', 'Today') : d.getDate() + '/' + (d.getMonth() + 1)) + ' ' + fmtTime(d))); }
          if (m.img) {
            msgs.appendChild(tap(h('div.bubble.photo' + (m.me ? '.me' : '.them'), h('img', { src: m.img, alt: '' })), () => { Snd.click(); viewer(m.img); }));
            return;
          }
          const text = tx(m.t);
          const big = !/\p{L}|\d/u.test(text) && [...text].length <= 6;
          const b = tap(h('div.bubble' + (m.me ? '.me' : '.them') + (big ? '.big' : ''), text), () => Voice.say(text, { force: true, pitch: m.me ? 1.4 : c.pitch || 1 }));
          msgs.appendChild(b);
        });
        msgs.appendChild(typing);
        requestAnimationFrame(() => { msgs.scrollTop = msgs.scrollHeight; });
      };
      Chat.view = draw;
      const answer = (text) => {
        clearTimeout(typingT);
        typingT = setTimeout(() => {
          if (Chat.openId !== id) { Chat.receive(id, Chat.reply(id, text)); return; }
          typing.classList.remove('hidden'); msgs.scrollTop = msgs.scrollHeight;
          typingT = setTimeout(() => { typing.classList.add('hidden'); Chat.receive(id, Chat.reply(id, text)); }, 1400 + Math.random() * 1500);
        }, 900);
      };
      const send = () => {
        const text = field.value.trim(); if (!text) return;
        Chat.thread(id).push({ me: true, t: text, at: Date.now() });
        save(); field.value = ''; sendBtn.classList.remove('on');
        Snd.whoosh(); draw();
        answer(text);
      };
      const sendPhoto = (src) => {
        const t = Chat.thread(id);
        t.push({ me: true, img: src, at: Date.now() });
        // giữ tối đa 6 ảnh mỗi cuộc trò chuyện cho nhẹ bộ nhớ
        let n = 0; for (let k = t.length - 1; k >= 0; k--) if (t[k].img && ++n > 6) t.splice(k, 1);
        save(); Snd.whoosh(); draw();
        answer('📷');
      };
      Chat.sendPhoto = sendPhoto;
      const pickPhoto = () => {
        KB.hide();
        const box = h('div.pick-sheet');
        const close = () => { box.classList.add('out'); setTimeout(() => box.remove(), 250); };
        const grid = h('div.pick-grid');
        Photos.load().forEach((p) => grid.appendChild(tap(h('div.ph-cell', { style: { backgroundImage: `url(${p.src})` } }), () => { close(); sendPhoto(p.src); })));
        box.append(h('div.pick-head', h('b', L('Chọn ảnh để gửi', 'Choose a photo')), tap(h('button', L('Huỷ', 'Cancel')), close)), h('div.scroll', grid));
        root.appendChild(box);
      };
      const field = makeField({ placeholder: L('Tin nhắn', 'Message'), autoCap: true, voice: true, enterLabel: L('gửi', 'send'), onEnter: send, onInput: (v) => sendBtn.classList.toggle('on', !!v.trim()), maxLen: 300 });
      const sendBtn = tap(h('button.chat-send', '↑'), send);
      const quick = h('div.chat-quick');
      (S.lang === 'en' ? ['👋 Hi!', '❤️ Love you', '😘', '🍚 I\'m hungry', '🏠 Come home', '🎉'] : ['👋 Chào!', '❤️ Yêu ' + (tx(c.me) || 'bạn'), '😘', '🍚 Con đói', '🏠 Về nhà nhé', '🎉'])
        .forEach((q) => quick.appendChild(tap(h('button', q), () => { Snd.click(); field.value = q; send(); })));
      root.append(head, msgs, quick, h('div.chat-bar', tap(h('button.chat-plus', '📷'), pickPhoto), tap(h('button.chat-plus', '😀'), () => { field.focus(); KB.layer = 'emoji'; KB.render(); }), h('div.chat-input', field.el, sendBtn)));
      draw();
    }

    function viewer(src) {
      const v = h('div.pick-view', h('img', { src, alt: '' }));
      tap(v, () => v.remove());
      root.appendChild(v);
    }

    if (arg && arg.cid) { thread(arg.cid); if (arg.img && Chat.sendPhoto) setTimeout(() => Chat.sendPhoto(arg.img), 350); } else list();
    return () => { clearTimeout(typingT); Chat.openId = null; Chat.view = null; };
  },
});
