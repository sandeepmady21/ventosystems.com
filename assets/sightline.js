(() => {
  const page = document.querySelector('.sl');
  const story = page.querySelector('.sl-room');
  const storyBoards = story.querySelectorAll('.sl-board');
  const swap = story.querySelector('.sl-swap');
  const [role, detail] = story.querySelectorAll('.sl-more span');
  swap.addEventListener('click', () => {
    const prep = story.classList.toggle('prep');
    storyBoards[0].hidden = prep;
    storyBoards[1].hidden = !prep;
    story.querySelector('.sl-pop small').textContent = prep ? 'Call prep' : 'Missed call';
    role.textContent = prep ? 'VP Consumer Revenue' : 'Daybreak News+';
    detail.textContent = prep ? '26s voicemail' : '13:15 local time';
    swap.firstChild.textContent = prep ? 'Back to Today ' : 'View call prep ';
    swap.querySelector('svg').style.transform = prep ? 'rotate(180deg)' : '';
    story.parentElement.querySelector('[role=status]').textContent = prep
      ? 'Call prep for Carol Jennings, VP Consumer Revenue. She left a 26-second voicemail.'
      : 'Today, Carol Jennings, missed call at Daybreak News+.';
  });

  // Only the selected tab participates in sequential keyboard navigation.
  const tabs = [...page.querySelectorAll('[role=tab]')];
  function select(btn) {
    tabs.forEach((b) => {
      const on = b === btn;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const k = {
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[e.key];
      if (tabs[k] && !e.metaKey && !e.altKey && !e.ctrlKey) {
        e.preventDefault();
        tabs[k].focus();
        select(tabs[k]);
      }
    });
  });

  // Screenshots and the two user-initiated clips share one native modal.
  const box = page.querySelector('.sl-modal'),
    heading = box.querySelector('b'),
    caption = box.querySelector('.sl-caption');
  const fit = box.querySelector('[data-fit]'),
    scroller = box.querySelector('.sl-modal-content'),
    image = scroller.querySelector('img');
  function resize(zoom) {
    scroller.classList.toggle('zoom', zoom);
    fit.setAttribute('aria-pressed', String(zoom));
    fit.setAttribute('aria-label', zoom ? 'Fit screen' : 'Zoom in');
    scroller.scrollTop = 0;
    scroller.scrollLeft = 0;
  }
  fit.addEventListener('click', () => resize(!scroller.classList.contains('zoom')));
  image.addEventListener('click', (e) => {
    const x = e.offsetX / image.clientWidth,
      y = e.offsetY / image.clientHeight;
    const zoom = !scroller.classList.contains('zoom');
    resize(zoom);
    if (zoom) {
      scroller.scrollLeft = image.clientWidth * x - scroller.clientWidth / 2;
      scroller.scrollTop = image.clientHeight * y - scroller.clientHeight / 2;
    }
  });
  page.querySelectorAll('[data-zoom],[data-clip]').forEach((trigger) =>
    trigger.addEventListener('click', () => {
      const key = trigger.dataset.zoom || trigger.dataset.clip,
        clip = !!trigger.dataset.clip;
      const photo = page.querySelector('#sl-panel-' + key + ' img');
      heading.textContent = page.querySelector('#sl-tab-' + key).textContent.trim();
      fit.hidden = clip;
      image.hidden = clip;
      resize(false);
      box.querySelectorAll('video').forEach((v) => (v.hidden = true));
      if (!clip) {
        image.src = photo.src;
        image.alt = photo.alt;
        caption.textContent = photo.alt;
        box.showModal();
      } else {
        const v = box.querySelector('[data-movie="' + key + '"]');
        caption.textContent =
          key === 'today'
            ? 'Open a reply from Today and review proposed meeting times in the prospect’s time zone.'
            : 'Review call prep in the browser, record the outcome and move to the next person.';
        v.hidden = false;
        v.currentTime = 0;
        box.showModal();
        v.play().catch(() => {});
      }
    }),
  );
  box.querySelector('[data-dismiss]').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => {
    if (
      e.target === box &&
      !(
        e.clientX >= box.offsetLeft &&
        e.clientX <= box.offsetLeft + box.offsetWidth &&
        e.clientY >= box.offsetTop &&
        e.clientY <= box.offsetTop + box.offsetHeight
      )
    )
      box.close();
  });
  box.addEventListener('close', () => box.querySelectorAll('video').forEach((v) => v.pause()));
  for (const event of ['hashchange', 'pagehide'])
    window.addEventListener(event, () => {
      if (box.open) box.close();
    });
})();
