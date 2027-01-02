// Selector de temas: cambia la pintura y el nombre de la historia.
(function () {
  var topics = document.getElementById('topics');
  var img = document.getElementById('story-img');
  var name = document.getElementById('story-topic');
  var title = document.getElementById('story-title');

  topics.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;

    topics.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    name.textContent = btn.textContent;
    title.textContent = btn.dataset.story;

    var src = 'img/tema-' + btn.dataset.n + '.webp';
    img.classList.add('is-changing');
    var next = new Image();
    next.onload = next.onerror = function () {
      // si ya se tocó otro tema, este no se aplica
      if (btn.getAttribute('aria-pressed') !== 'true') return;
      img.src = src;
      img.alt = btn.dataset.alt;
      img.classList.remove('is-changing');
    };
    next.src = src;
  });
})();

// Reproductor del avance de audio.
(function () {
  var aud = document.getElementById('aud');
  var play = document.getElementById('play');
  var seek = document.getElementById('seek');
  var now = document.getElementById('now');
  var dur = document.getElementById('dur');
  var error = document.getElementById('player-error');

  function time(s) {
    s = Math.floor(s || 0);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function playing(on) {
    play.classList.toggle('is-playing', on);
    play.setAttribute('aria-label', on ? 'Pausar el avance' : 'Escuchar el avance');
  }

  play.addEventListener('click', function () {
    error.hidden = true;
    if (aud.paused) {
      if (aud.error) aud.load();
      aud.play().catch(function () { error.hidden = false; });
    } else {
      aud.pause();
    }
  });
  aud.addEventListener('play', function () { playing(true); });
  aud.addEventListener('pause', function () { playing(false); });
  aud.addEventListener('ended', function () { aud.currentTime = 0; });
  aud.addEventListener('loadedmetadata', function () { dur.textContent = time(aud.duration); });
  aud.addEventListener('timeupdate', function () {
    now.textContent = time(aud.currentTime);
    if (aud.duration) seek.value = (aud.currentTime / aud.duration) * 100;
  });
  seek.addEventListener('input', function () {
    if (aud.duration) aud.currentTime = (seek.value / 100) * aud.duration;
  });
})();
