/* Five Nights at STONKIES — the night shift itself. */
(() => {
  const $ = (id) => document.getElementById(id);

  const NIGHT_LEN = 90;
  const NIGHTS = [
    { move: 9.5, lunge: 7.0, retreat: 3.4 },
    { move: 7.4, lunge: 5.2, retreat: 3.2 },
    { move: 6.0, lunge: 4.0, retreat: 3.0 },
    { move: 5.0, lunge: 3.2, retreat: 2.8 },
    { move: 4.2, lunge: 2.6, retreat: 2.6 }
  ];

  const CALLS = [
    [
      "Hello? Hello, hello! Uh, welcome to your new summer job at Stonky's Pizza. I'm not here to talk your ear off tonight, I'm just... leaving a message. So. Stonky walks at night, and company policy says keep him out of your office. The doors on either side of you, that's what they're for. Close them if he gets close.",
      "You've also got a torch on the desk. The battery's limited, so don't burn it. If you catch Stonky in the halls, shine it right at him. He hates the light. He'll go running back to his stage, just like that.",
      "And the cameras. Five of them, one for every room he uses. If you're watching him, he just... stops. Like he knows. But the screen eats the power, and so do the doors. Uh. Good luck tonight."
    ],
    [
      "Hey! Night two. You made it. Uh, Stonky's a little quicker tonight. He remembers things. If you slam a door in his face he'll wait out there a while before he gives up. So don't open it too early. That's how the last guy went.",
      "Oh, and, uh, the power. When it hits zero, everything opens up. The doors, the cameras. Lights out. If that happens, keep the torch handy. It might be the only thing between you and him. Might.",
      "And, uh, one more thing. Don't let him see you get comfortable. He knows when you're relaxed. That's when he moves."
    ],
    [
      "Hey, uh, so. Night three. You're doing better than I did. I almost didn't leave this message. Anyway, Stonky doesn't just pick a side anymore. He'll switch. Watch both halls. Don't stare at one camera so long you forget the other side of the room.",
      "And he's learning the torch trick. He'll wait just out of the light. If you see him in the corner cam and you flash him, he'll go, but he comes back faster now. Sorry.",
      "The doors hold him. The light burns him. The cameras stop him. That's all of it. That's the whole job. Everything else is just... waiting for six."
    ],
    [
      "Uh, hey. Uh. This is the last message they let me record. Whatever happens tonight, don't let him get close enough to see his face. I've seen his face. It's... the fangs are... they're not plastic, man. They're not plastic.",
      "If he gets in... don't scream. He likes the screaming. Please don't give him the screaming. Just... I'm sorry. I'm so sorry.",
      "There's nothing out there. No cameras in the office. Just you, the doors, the torch, and whatever he's become. Keep breathing. Keep the doors shut. Keep the light on him."
    ],
    [
      "You're still there? ...Okay. Okay. He's not going to let you leave now. He's been waiting for someone who lasts this long. Keep the doors shut. Keep the light on him. When the clock hits six, don't look back. Just run.",
      "And, uh... happy birthday. I guess. He really likes birthdays. He really, really likes birthdays.",
      "The stage cam. If he isn't on the stage, he's somewhere. If he's somewhere, watch it. If he's watching you... finish your shift. Please finish your shift."
    ]
  ];

  const SAVE_KEY = 'stonkies.progress.v1';

  const state = {
    phase: 'menu',
    night: 1,
    unlocked: 1,
    time: 0,
    clockHour: 0,
    clockLabel: '12:00 AM',
    power: 100,
    torchLevel: 100,
    doors: { L: false, R: false },
    doorAnim: { L: 0, R: 0 },
    camsUp: false,
    camRoom: 'start',
    torch: { L: false, R: false },
    torchRegenWait: 0,
    stonky: { room: 'start', side: null, timer: 0, lunge: 0, block: 0, away: 2.4, frozen: false },
    blackout: false,
    pending: null,
    nextCallAt: 0,
    callIndex: 0,
    phone: { visible: false, text: '', typed: 0, hideAt: 0 },
    scareT: 0
  };

  let last = 0;

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */

  function boot() {
    loadProgress();
    Render.init();
    wire();
    showMenu();
    window.addEventListener('pointerdown', () => Snd.unlock(), true);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) Snd.unlock();
    });
    last = 0;
    requestAnimationFrame(frame);
  }

  function frame(ts) {
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    tick(dt, ts / 1000);
    requestAnimationFrame(frame);
  }

  function tick(dt, t) {
    easeDoors(dt);

    if (state.phase === 'night') {
      updateNight(dt);
    } else if (state.phase === 'scare') {
      state.scareT += dt;
      Render.drawScare(state.scareT);
      if (state.scareT > 3.15) {
        state.scareT = 0;
        $('scare').classList.add('hidden');
        showDead();
      }
    }

    if (state.phase !== 'scare') Render.draw(state, t);
    updateHud();
    updateHint();
  }

  /* ------------------------------------------------------------------ */
  /* the night                                                           */
  /* ------------------------------------------------------------------ */

  function updateNight(dt) {
    const cfg = NIGHTS[state.night - 1];
    state.time += dt;
    const hoursFrac = Math.min(6, state.time / NIGHT_LEN * 6);
    state.clockHour = Math.floor(hoursFrac);
    const mins = Math.floor((hoursFrac - state.clockHour) * 60);
    state.clockLabel = (state.clockHour === 0 ? 12 : state.clockHour) + ':' + (mins < 10 ? '0' + mins : String(mins)) + ' AM';

    let drain = 0.34;
    if (state.camsUp) drain += 2.0;
    if (state.doors.L) drain += 0.62;
    if (state.doors.R) drain += 0.62;
    if (state.power > 0) {
      state.power = Math.max(0, state.power - drain * dt);
      if (state.power <= 0) powerOut();
    }

    const shining = state.torch.L || state.torch.R;
    if (shining && state.torchLevel > 0) {
      state.torchLevel = Math.max(0, state.torchLevel - 17 * dt);
      state.torchRegenWait = 0;
      if (state.torchLevel <= 0) {
        state.torch.L = false;
        state.torch.R = false;
        Snd.click();
        syncButtons();
      }
    } else if (state.torchLevel < 100) {
      state.torchRegenWait += dt;
      if (state.torchRegenWait > 0.55) {
        state.torchLevel = Math.min(100, state.torchLevel + 7.5 * dt);
      }
    }

    if (shining && state.torchLevel > 0) {
      for (const side of ['L', 'R']) {
        if (state.torch[side] && state.stonky.side === side && state.stonky.room !== 'start') {
          repel();
        }
      }
    }

    updateStonky(dt, cfg);
    updatePhone(dt);

    if (state.time >= NIGHT_LEN && state.phase === 'night') winNight();
  }

  function powerOut() {
    if (state.phase !== 'night') return;
    state.blackout = true;
    state.camsUp = false;
    $('cam-strip').classList.add('hidden');
    Snd.staticOff();
    Snd.blackout();
    Snd.vibe(120);
    if (state.doors.L || state.doors.R) {
      state.doors.L = false;
      state.doors.R = false;
      Snd.door(false);
    }
    syncButtons();
    syncCams();
  }

  function easeDoors(dt) {
    for (const side of ['L', 'R']) {
      const target = state.doors[side] ? 1 : 0;
      state.doorAnim[side] += (target - state.doorAnim[side]) * Math.min(1, dt * 11);
      if (Math.abs(target - state.doorAnim[side]) < 0.01) state.doorAnim[side] = target;
    }
  }

  /* ------------------------------------------------------------------ */
  /* stonky                                                              */
  /* ------------------------------------------------------------------ */

  function updateStonky(dt, cfg) {
    const st = state.stonky;
    st.frozen = state.camsUp && state.power > 0 && state.camRoom === st.room;

    if (st.away > 0) st.away = Math.max(0, st.away - dt);

    const speed = state.blackout ? 0.72 : 1;
    if (!st.frozen && st.away <= 0) {
      st.timer += dt;
      if (st.timer >= cfg.move * speed) {
        st.timer = 0;
        advance(st);
      }
    }

    if (st.room.endsWith('2') && !st.frozen) {
      if (state.doors[st.side]) {
        st.lunge = 0;
        st.block += dt;
        if (st.block >= cfg.retreat) {
          st.block = 0;
          st.lunge = 0;
          st.room = st.side + '1';
          st.timer = 0;
          st.away = 1.4;
          Snd.clank();
        }
      } else {
        st.block = 0;
        st.lunge += dt;
        if (st.lunge >= cfg.lunge) jumpscare();
      }
    }
  }

  function advance(st) {
    if (st.room === 'start') {
      st.side = Math.random() < 0.5 ? 'L' : 'R';
      st.room = st.side + '1';
      st.timer = 0;
      Snd.step(st.side === 'L' ? -0.6 : 0.6);
    } else if (st.room[1] === '1') {
      st.room = st.side + '2';
      st.lunge = 0;
      st.block = 0;
      st.timer = 0;
      Snd.step(st.side === 'L' ? -0.85 : 0.85);
    }
  }

  function repel() {
    const st = state.stonky;
    st.room = 'start';
    st.side = null;
    st.timer = 0;
    st.lunge = 0;
    st.block = 0;
    st.away = 2.4;
    state.torchLevel = Math.max(0, state.torchLevel - 6);
    Snd.flee();
    Snd.vibe(40);
  }

  function jumpscare() {
    if (state.phase !== 'night') return;
    state.phase = 'scare';
    state.scareT = 0;
    state.torch.L = false;
    state.torch.R = false;
    state.camsUp = false;
    $('cam-strip').classList.add('hidden');
    hidePhone();
    Snd.staticOff();
    Snd.humStop();
    Snd.screech();
    Snd.vibe([0, 500, 90, 350, 90, 600]);
    $('scare').classList.remove('hidden');
    syncButtons();
    syncCams();
    Render.drawScare(0);
  }

  /* ------------------------------------------------------------------ */
  /* phone calls                                                         */
  /* ------------------------------------------------------------------ */

  function updatePhone(dt) {
    const ph = state.phone;
    if (ph.visible) {
      ph.typed = Math.min(ph.text.length, ph.typed + dt * 34);
      $('phone-text').textContent = ph.text.slice(0, Math.floor(ph.typed));
      if (state.time >= ph.hideAt) hidePhone();
    }

    if (state.pending) {
      state.pending.at -= dt;
      if (state.pending.at <= 0) {
        const text = state.pending.text;
        state.pending = null;
        showPhone(text);
      }
      return;
    }

    const list = CALLS[state.night - 1] || [];
    if (state.callIndex < list.length && state.time >= state.nextCallAt) {
      Snd.ring();
      Snd.vibe(60);
      state.pending = { text: list[state.callIndex], at: 1.3 };
      state.callIndex += 1;
      state.nextCallAt = state.time + 26;
    }
  }

  function showPhone(text) {
    state.phone = { visible: true, text, typed: 0, hideAt: state.time + 16 };
    $('phone').classList.remove('hidden');
    $('phone-text').textContent = '';
    Snd.speak(text);
  }

  function hidePhone() {
    state.phone.visible = false;
    $('phone').classList.add('hidden');
    Snd.shush();
  }

  /* ------------------------------------------------------------------ */
  /* doors, cameras, torch input                                         */
  /* ------------------------------------------------------------------ */

  function toggleDoor(side) {
    if (state.phase !== 'night') return;
    if (state.power <= 0) {
      Snd.click();
      return;
    }
    state.doors[side] = !state.doors[side];
    Snd.door(state.doors[side]);
    syncButtons();
  }

  function toggleCams() {
    if (state.phase !== 'night') return;
    if (state.power <= 0) {
      Snd.click();
      return;
    }
    state.camsUp = !state.camsUp;
    if (state.camsUp) Snd.staticOn();
    else Snd.staticOff();
    Snd.click();
    syncCams();
    syncButtons();
  }

  function toggleTorch(side) {
    if (state.phase !== 'night') return;
    if (state.torch[side]) {
      state.torch[side] = false;
      Snd.click();
      syncButtons();
      return;
    }
    if (state.torchLevel <= 0) {
      Snd.click();
      return;
    }
    state.torch.L = false;
    state.torch.R = false;
    state.torch[side] = true;
    Snd.click();
    syncButtons();
  }

  /* ------------------------------------------------------------------ */
  /* the screens                                                         */
  /* ------------------------------------------------------------------ */

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function overlay() {
    const o = $('overlay');
    o.classList.remove('hidden');
    o.innerHTML = '';
    return o;
  }

  function hideOverlay() {
    $('overlay').classList.add('hidden');
  }

  function showMenu() {
    state.phase = 'menu';
    state.camsUp = false;
    state.torch.L = false;
    state.torch.R = false;
    hidePhone();
    Snd.humStop();
    Snd.staticOff();
    $('scare').classList.add('hidden');
    syncButtons();
    syncCams();

    const o = overlay();
    o.appendChild(el('div', 'subtitle', 'STONKIES PIZZERIA &amp; PARTY PLACE'));
    o.appendChild(el('h1', 'title', 'FIVE NIGHTS<br><span class="red">AT STONKIES</span>'));

    const nights = el('div', 'nights');
    for (let i = 1; i <= 5; i++) {
      const locked = i > state.unlocked;
      const b = el('button', 'night-btn' + (locked ? ' locked' : '') + (i === state.unlocked ? ' on' : ''), String(i));
      b.disabled = locked;
      b.addEventListener('click', () => startNight(i));
      nights.appendChild(b);
    }
    o.appendChild(nights);

    o.appendChild(el('div', 'help',
      '<b>LEFT / RIGHT DOORS</b> &mdash; shut one to stop Stonky. He waits, then gives up.<br>' +
      '<b>TORCH</b> &mdash; tap a side to shine it, tap again to put it out. The battery drains, and Stonky runs back to his stage.<br>' +
      '<b>CAMERAS</b> &mdash; tap CAMERAS, then pick a room from the strip to watch it. The room he is in freezes him, but the feed drains the office power fast, so put it down.<br>' +
      '<b>POWER</b> at zero opens every door and kills the cameras.'));

    const toggles = el('div', 'toggles');
    const sound = el('button', 'toggle' + (Snd.soundEnabled() ? ' on' : ''), 'SOUND');
    sound.addEventListener('click', () => {
      Snd.setSound(!Snd.soundEnabled());
      sound.classList.toggle('on', Snd.soundEnabled());
      if (Snd.soundEnabled()) Snd.click();
    });
    const voice = el('button', 'toggle' + (Snd.voiceEnabled() ? ' on' : ''), 'PHONE VOICE');
    voice.addEventListener('click', () => {
      Snd.setVoice(!Snd.voiceEnabled());
      voice.classList.toggle('on', Snd.voiceEnabled());
    });
    toggles.appendChild(sound);
    toggles.appendChild(voice);
    o.appendChild(toggles);

    const start = el('button', 'big-btn', 'START NIGHT ' + state.unlocked);
    start.addEventListener('click', () => startNight(state.unlocked));
    o.appendChild(start);
  }

  function startNight(n) {
    hideOverlay();
    state.phase = 'night';
    state.night = Math.max(1, Math.min(5, n));
    state.time = 0;
    state.clockHour = 0;
    state.clockLabel = '12:00 AM';
    state.power = 100;
    state.torchLevel = 100;
    state.blackout = false;
    state.doors.L = false;
    state.doors.R = false;
    state.doorAnim.L = 0;
    state.doorAnim.R = 0;
    state.camsUp = false;
    state.camRoom = 'start';
    state.torch.L = false;
    state.torch.R = false;
    state.torchRegenWait = 0;
    state.stonky = { room: 'start', side: null, timer: 0, lunge: 0, block: 0, away: 2.4, frozen: false };
    state.callIndex = 0;
    state.nextCallAt = 2.8;
    state.phone = { visible: false, text: '', typed: 0, hideAt: 0 };
    state.pending = null;
    state.scareT = 0;

    Snd.unlock();
    hidePhone();
    $('scare').classList.add('hidden');
    $('cam-strip').classList.add('hidden');
    Snd.humStart();
    Snd.click();
    syncButtons();
    syncCams();
    updateHud();
  }

  function winNight() {
    state.phase = 'won';
    state.camsUp = false;
    state.torch.L = false;
    state.torch.R = false;
    hidePhone();
    Snd.humStop();
    Snd.staticOff();
    Snd.chime();
    Snd.vibe([60, 80, 60]);
    if (state.night >= state.unlocked) {
      state.unlocked = Math.min(5, state.night + 1);
      saveProgress();
    }

    const o = overlay();
    o.appendChild(el('div', 'subtitle', '6:00 AM'));
    o.appendChild(el('h1', 'title', 'YOU<br><span class="red">SURVIVED</span>'));
    o.appendChild(el('div', 'subtitle', 'NIGHT ' + state.night + ' COMPLETE'));

    if (state.night < 5) {
      const next = el('button', 'big-btn', 'NEXT NIGHT');
      next.addEventListener('click', () => startNight(state.night + 1));
      o.appendChild(next);
    } else {
      o.appendChild(el('div', 'help', 'You made it through the whole week. Stonky will remember you.'));
    }

    const menu = el('button', 'small-btn', 'BACK TO MENU');
    menu.addEventListener('click', showMenu);
    o.appendChild(menu);
    syncButtons();
    syncCams();
  }

  function showDead() {
    state.phase = 'dead';
    state.camsUp = false;
    state.torch.L = false;
    state.torch.R = false;
    Snd.humStop();
    Snd.staticOff();
    const o = overlay();
    o.appendChild(el('div', 'subtitle', 'NIGHT ' + state.night));
    o.appendChild(el('h1', 'title', 'STONKY<br><span class="red">GOT YOU</span>'));

    const retry = el('button', 'big-btn', 'TRY AGAIN');
    retry.addEventListener('click', () => startNight(state.night));
    o.appendChild(retry);

    const menu = el('button', 'small-btn', 'BACK TO MENU');
    menu.addEventListener('click', showMenu);
    o.appendChild(menu);
  }

  /* ------------------------------------------------------------------ */
  /* hud                                                                 */
  /* ------------------------------------------------------------------ */

  function updateHud() {
    $('hud-night').textContent = String(state.night);
    $('hud-clock').textContent = state.phase === 'menu' ? '12:00 AM' : (state.clockLabel || '12:00 AM');

    const p = $('bar-power');
    p.style.width = state.power.toFixed(1) + '%';
    p.className = state.power > 50 ? 'good' : state.power > 20 ? 'warn' : 'crit';

    const tb = $('bar-torch');
    tb.style.width = state.torchLevel.toFixed(1) + '%';
    tb.className = state.torchLevel > 35 ? 'torchgood' : 'torchcrit';
  }

  function updateHint() {
    const h = $('hint');
    let text = '';
    if (state.phase === 'night' && !state.camsUp) {
      const st = state.stonky;
      if (state.power <= 0) {
        text = 'POWER OUT — TORCH THE HALLS';
      } else if (st.room.endsWith('2')) {
        text = state.doors[st.side]
          ? 'WAIT HIM OUT'
          : (st.side === 'L' ? 'SHUT THE LEFT DOOR!' : 'SHUT THE RIGHT DOOR!');
      } else if (st.room === 'L1' || st.room === 'R1') {
        if (state.torchLevel <= 0) {
          text = 'TORCH EMPTY — WAIT';
        } else {
          text = st.side === 'L' ? 'TORCH THE LEFT HALL' : 'TORCH THE RIGHT HALL';
        }
      } else if (state.time < 12) {
        text = 'DOORS SHUT HIM OUT — TORCH SENDS HIM BACK';
      }
    }
    if (text) {
      if (h.textContent !== text) h.textContent = text;
      h.classList.add('show');
    } else {
      h.classList.remove('show');
    }
  }

  function syncButtons() {
    $('btn-door-l').classList.toggle('on', state.doors.L);
    $('btn-door-r').classList.toggle('on', state.doors.R);
    $('btn-cam').classList.toggle('on', state.camsUp);
    $('btn-torch-l').classList.toggle('on', state.torch.L);
    $('btn-torch-r').classList.toggle('on', state.torch.R);
  }

  function syncCams() {
    $('cam-strip').classList.toggle('hidden', !state.camsUp);
    $('controls').classList.toggle('hidden', state.camsUp);
    document.querySelectorAll('.cam-btn').forEach((b) => {
      b.classList.toggle('on', b.dataset.cam === state.camRoom);
    });
  }

  /* ------------------------------------------------------------------ */
  /* wiring                                                              */
  /* ------------------------------------------------------------------ */

  function wire() {
    const tap = (id, fn) => {
      const b = $(id);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        fn();
      });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    };

    tap('btn-door-l', () => toggleDoor('L'));
    tap('btn-door-r', () => toggleDoor('R'));
    tap('btn-cam', toggleCams);
    tap('btn-torch-l', () => toggleTorch('L'));
    tap('btn-torch-r', () => toggleTorch('R'));

    document.querySelectorAll('.cam-btn').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!state.camsUp) return;
        state.camRoom = b.dataset.cam;
        Snd.click();
        syncCams();
      });
    });

    /* a tap on the feed also steps to the next camera */
    const order = ['start', 'L1', 'L2', 'R1', 'R2'];
    $('scene').addEventListener('pointerdown', () => {
      if (!state.camsUp) return;
      const i = order.indexOf(state.camRoom);
      state.camRoom = order[(i + 1) % order.length];
      Snd.click();
      syncCams();
    });

    $('phone-x').addEventListener('click', hidePhone);

    $('cam-close').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state.camsUp) toggleCams();
    });
  }

  /* ------------------------------------------------------------------ */
  /* saved progress                                                      */
  /* ------------------------------------------------------------------ */

  function loadProgress() {
    try {
      const n = parseInt(localStorage.getItem(SAVE_KEY) || '1', 10);
      if (n >= 1 && n <= 5) state.unlocked = n;
    } catch (e) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, String(state.unlocked));
    } catch (e) {}
  }

  window.addEventListener('load', boot);
})();
