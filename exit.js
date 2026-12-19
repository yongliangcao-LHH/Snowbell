'use strict';

// Keep the exit action inside the current game window. The browser decides
// whether this page can close itself.
window.SnowExit = (() => {
  function power() {
    return path('M50 25V49M35 34A24 24 0 1 0 65 34', 'none', '#fff', 8);
  }

  function face() {
    return svg(circ(50,53,46,'#493179') + circ(50,50,46,gl('rim'),'#643d80',2) +
      circ(50,49,40,gl('ruby'),'white',2) + circ(50,46,37,'#ff89573d') +
      path('M19 36Q40 -3 81 30Q53 20 19 36', '#fff5') + power());
  }

  function button() {
    return `<button type="button" data-k="quit" aria-label="Exit" title="Exit" class="pos orb"
      style="${pc(1463,30,90,90)}">${face()}</button>`;
  }

  function open() {
    if (screen !== 'home' || busy || modal.firstElementChild) return;
    audio.stopVoice();
    sfx('tap');
    game.inert = true;
    const back = x => big('exitBack', 'Back', x, 529, 292, 103, 'undo', 'alt');
    const yes = btn('exitYes', 'Yes', svg(power()) + 'Yes', 828, 529, 292, 103,
      'cta', 'background:linear-gradient(#ff8f79,#ee445c);color:white;text-shadow:0 3px #ac3651');
    modal.innerHTML = `<div class="shade" role="dialog" aria-modal="true" aria-label="Exit game?">
      ${at('',394,303,812,395,'plaque') + at(face(),731,225,138,138,'sh')}
      ${txt('Exit game?',431,377,738,110,74,'panel-title') + back(626) + yes}
    </div>`;
    const dialog = modal.firstElementChild;
    const focusBack = () => dialog.querySelector('[data-k="exitBack"]').focus({preventScroll:true});
    focusBack();
    dialog.addEventListener('click', e => {
      const action = e.target.closest('button')?.dataset.k;
      if (action === 'exitBack') {
        closeOptions();
        keyEl('quit')?.focus({preventScroll:true});
        sfx('tap');
      } else if (action === 'exitYes') {
        save();
        try { window.close(); } catch {}
        // A regular tab with previous navigation may refuse window.close().
        setTimeout(() => {
          if (window.closed || !dialog.isConnected) return;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          dialog.setAttribute('aria-label', 'Close this tab to exit.');
          dialog.innerHTML = at('',394,303,812,395,'plaque') +
            txt('Close this tab to exit.',410,348,780,85,54,'panel-title') +
            txt('On Windows, press Ctrl + W.',410,435,780,60,38,'') + back(800);
          focusBack();
        }, 400);
      }
    });
  }

  return {button, open};
})();
