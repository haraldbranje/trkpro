/**
 * TRK PRO — Beat Station Sync, Audio Player & Multi-language Modal Engine
 * Reads lang & data-root from <html> (document.documentElement)
 * Loads ${root}beatstation/beats.json with automatic 4-beat fallback
 */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '56966362642';
  var latestGrid = document.getElementById('latest-beats-grid');
  var catalogGrid = document.getElementById('beats-catalog-grid');

  if (!latestGrid && !catalogGrid) return;

  var docEl = document.documentElement;
  var lang = (docEl.getAttribute('lang') || 'es').slice(0, 2).toLowerCase();
  if (!{ es: 1, en: 1, fr: 1, pt: 1 }[lang]) lang = 'es';

  var rawRoot = docEl.getAttribute('data-root') || (catalogGrid ? '../' : './');
  var root = rawRoot.endsWith('/') ? rawRoot : rawRoot + '/';

  var jsonUrl = root + 'beatstation/beats.json';
  var stationBase = root + 'beatstation/?lang=' + lang;
  var beatsPageUrl = (lang === 'es' ? root + 'beats/' : root + lang + '/beats/');

  var I18N = {
    es: {
      allGenres: 'Todos',
      homeLicenseBtn: 'Descargar / Licencia',
      writeStationBtn: 'Escribir en Station',
      downloadMp3Btn: 'Descargar MP3',
      rowWavBtn: 'WAV / Trackout',
      rowStationBtn: 'Station',
      playAria: 'Reproducir ',
      pauseAria: 'Pausar ',
      wavTrackoutBtn: 'WAV / Trackout / Exclusiva',
      emptyTitle: 'Sin instrumentales con esos filtros',
      emptyDesc: 'Prueba limpiar el buscador o seleccionar otro rango de BPM y género.',
      waLicensePrefix: 'Hola TRK PRO, quiero consultar disponibilidad WAV/Trackout del beat: ',
      waModalText: 'Hola, vengo de TRK Pro Lab & Beat Station'
    },
    en: {
      allGenres: 'All',
      homeLicenseBtn: 'Download / License',
      writeStationBtn: 'Write in Station',
      downloadMp3Btn: 'Download MP3',
      rowWavBtn: 'WAV / Trackout',
      rowStationBtn: 'Station',
      playAria: 'Play ',
      pauseAria: 'Pause ',
      wavTrackoutBtn: 'WAV / Trackout / Exclusive',
      emptyTitle: 'No instrumentals match these filters',
      emptyDesc: 'Try clearing the search input or selecting another BPM range and genre.',
      waLicensePrefix: 'Hello TRK PRO, I would like to check WAV/Trackout availability for the beat: ',
      waModalText: 'Hello, I am coming from TRK Pro Lab & Beat Station'
    },
    fr: {
      allGenres: 'Tous',
      homeLicenseBtn: 'Télécharger / Licence',
      writeStationBtn: 'Écrire dans Station',
      downloadMp3Btn: 'Télécharger MP3',
      rowWavBtn: 'WAV / Trackout',
      rowStationBtn: 'Station',
      playAria: 'Lire ',
      pauseAria: 'Mettre en pause ',
      wavTrackoutBtn: 'WAV / Trackout / Exclusive',
      emptyTitle: 'Aucun instrumental ne correspond à ces filtres',
      emptyDesc: 'Essayez de vider la recherche ou de choisir une autre plage de BPM et un autre genre.',
      waLicensePrefix: 'Bonjour TRK PRO, je souhaite vérifier la disponibilité WAV/Trackout pour le beat : ',
      waModalText: 'Bonjour, je viens de TRK Pro Lab & Beat Station'
    },
    pt: {
      allGenres: 'Todos',
      homeLicenseBtn: 'Baixar / Licença',
      writeStationBtn: 'Escrever na Station',
      downloadMp3Btn: 'Baixar MP3',
      rowWavBtn: 'WAV / Trackout',
      rowStationBtn: 'Station',
      playAria: 'Reproduzir ',
      pauseAria: 'Pausar ',
      wavTrackoutBtn: 'WAV / Trackout / Exclusiva',
      emptyTitle: 'Nenhum instrumental encontrado com esses filtros',
      emptyDesc: 'Tente limpar a busca ou escolher outro intervalo de BPM e gênero.',
      waLicensePrefix: 'Olá TRK PRO, gostaria de consultar disponibilidade WAV/Trackout do beat: ',
      waModalText: 'Olá, vim do TRK Pro Lab & Beat Station'
    }
  };

  var t = I18N[lang];

  var FALLBACK_BEATS = [
    {
      id: 'trk-fallback-1',
      title: 'Noche en el Studio',
      producer: 'TRK PRO',
      genre: 'Trap',
      bpm: 140,
      key: 'F#m',
      audioUrl: './beats/noche-en-el-studio.mp3'
    },
    {
      id: 'trk-fallback-2',
      title: 'Código Urbano',
      producer: 'TRK PRO',
      genre: 'Reggaetón',
      bpm: 94,
      key: 'Cm',
      audioUrl: './beats/codigo-urbano.mp3'
    },
    {
      id: 'trk-fallback-3',
      title: 'Cinta Analógica',
      producer: 'TRK PRO',
      genre: 'Boom Bap',
      bpm: 88,
      key: 'Dm',
      audioUrl: './beats/cinta-analogica.mp3'
    },
    {
      id: 'trk-fallback-4',
      title: 'Subgrave 808',
      producer: 'TRK PRO',
      genre: 'Drill',
      bpm: 144,
      key: 'Gm',
      audioUrl: './beats/subgrave-808.mp3'
    }
  ];

  var allBeats = [];
  var activeGenre = 'all';
  var searchQuery = '';
  var bpmRange = 'all';
  var generatedBlobCache = {};

  function resolveAudioPath(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (trimmed.indexOf('./beats/') === 0) {
      return root + 'beatstation/beats/' + trimmed.slice('./beats/'.length);
    }
    return trimmed;
  }

  function normalizeBeat(raw, index) {
    var title = raw.title || raw.name || ('Beat ' + (index + 1));
    var producer = raw.producer || 'TRK PRO';
    var genre = raw.genre || raw.style || 'Urbano';
    var bpm = Number(raw.bpm) || 120;
    var key = raw.key || 'Cm';
    var rawAudio = raw.audioUrl || raw.url || raw.file || '';
    var audioUrl = resolveAudioPath(rawAudio);

    return {
      id: raw.id || ('trk-beat-' + index),
      title: title,
      producer: producer,
      genre: genre,
      bpm: bpm,
      key: key,
      audioUrl: audioUrl,
      rawAudio: rawAudio
    };
  }

  /* Synthesizes a playable studio groove WAV Blob in-browser when an MP3 file is not hosted */
  function getPreviewWavBlobUrl(beat) {
    if (generatedBlobCache[beat.id]) return generatedBlobCache[beat.id];

    var sampleRate = 22050;
    var durationSec = 8;
    var numSamples = sampleRate * durationSec;
    var buffer = new ArrayBuffer(44 + numSamples * 2);
    var view = new DataView(buffer);

    function writeString(offset, str) {
      for (var i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    var bpm = beat.bpm || 120;
    var beatSec = 60 / bpm;
    var rootMap = { C: 65.41, D: 73.42, E: 82.41, F: 87.31, G: 98.0, A: 110.0, B: 123.47 };
    var rootLetter = (beat.key || 'C').charAt(0).toUpperCase();
    var rootFreq = rootMap[rootLetter] || 65.41;

    for (var i = 0; i < numSamples; i++) {
      var time = i / sampleRate;
      var beatPos = (time % beatSec) / beatSec;
      var barBeat = Math.floor(time / beatSec) % 4;

      var kick = 0;
      if (barBeat === 0 || barBeat === 2) {
        var kickEnv = Math.exp(-beatPos * 12);
        kick = Math.sin(2 * Math.PI * (110 * Math.exp(-beatPos * 18) + 45) * time) * kickEnv * 0.55;
      }

      var snare = 0;
      if (barBeat === 1 || barBeat === 3) {
        var snEnv = Math.exp(-beatPos * 16);
        snare = ((Math.sin(time * 950) + (Math.random() * 2 - 1) * 0.5) * snEnv) * 0.25;
      }

      var bass = Math.sin(2 * Math.PI * rootFreq * time) * 0.22 * (1 - beatPos * 0.35);
      var pad = Math.sin(2 * Math.PI * (rootFreq * 3) * time) * 0.08 + Math.sin(2 * Math.PI * (rootFreq * 4.5) * time) * 0.05;

      var sample = Math.max(-0.95, Math.min(0.95, kick + snare + bass + pad));
      view.setInt16(44 + i * 2, sample * 32767, true);
    }

    var blob = new Blob([buffer], { type: 'audio/wav' });
    var blobUrl = URL.createObjectURL(blob);
    generatedBlobCache[beat.id] = blobUrl;
    return blobUrl;
  }

  function pauseOtherAudio(currentAudio) {
    document.querySelectorAll('audio[data-beat-audio]').forEach(function (audioEl) {
      if (audioEl !== currentAudio && !audioEl.paused) {
        audioEl.pause();
      }
    });
    document.querySelectorAll('.beat-card, .beat-row').forEach(function (item) {
      var itemAudio = item.querySelector('audio[data-beat-audio]');
      var playing = Boolean(itemAudio && !itemAudio.paused);
      item.classList.toggle('is-playing', playing);
      var vizBtn = item.querySelector('.beat-viz-btn');
      if (vizBtn) {
        vizBtn.setAttribute('aria-pressed', String(playing));
        var beatTitle = vizBtn.getAttribute('data-beat-title') || '';
        vizBtn.setAttribute('aria-label', (playing ? t.pauseAria : t.playAria) + beatTitle);
      }
    });
  }

  /* MP3 Download Modal */
  var modalEl = document.querySelector('[data-mp3-modal]');
  var modalTitleEl = modalEl ? modalEl.querySelector('[data-modal-beat-title]') : null;
  var modalDownloadBtn = modalEl ? modalEl.querySelector('[data-modal-download-btn]') : null;
  var modalWaBtn = modalEl ? modalEl.querySelector('[data-modal-wa-btn]') : null;
  var modalCloseBtns = modalEl ? modalEl.querySelectorAll('[data-modal-close]') : [];

  function closeMp3Modal() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  function openMp3Modal(beat, playableUrl) {
    if (!modalEl) return;
    if (modalTitleEl) {
      modalTitleEl.textContent = beat.title;
    }
    if (modalDownloadBtn) {
      var safeFile = beat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-trk-pro.mp3';
      modalDownloadBtn.setAttribute('href', playableUrl || getPreviewWavBlobUrl(beat));
      modalDownloadBtn.setAttribute('download', safeFile);
    }
    if (modalWaBtn) {
      modalWaBtn.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(t.waModalText);
    }
    modalEl.classList.add('is-open');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  if (modalEl) {
    modalCloseBtns.forEach(function (btn) {
      btn.addEventListener('click', closeMp3Modal);
    });
    modalEl.addEventListener('click', function (event) {
      if (event.target === modalEl) closeMp3Modal();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && modalEl.classList.contains('is-open')) {
        closeMp3Modal();
      }
    });
  }

  function createBeatCard(beat, compactHomeMode) {
    var card = document.createElement('article');
    card.className = 'beat-card';
    card.setAttribute('data-beat-id', beat.id);

    var cover = document.createElement('div');
    cover.className = 'beat-cover';

    var coverBrand = document.createElement('div');
    coverBrand.className = 'beat-cover-brand';
    coverBrand.textContent = 'TRK PRO · ' + beat.producer.toUpperCase();

    var bars = document.createElement('div');
    bars.className = 'beat-cover-bars';
    bars.setAttribute('aria-hidden', 'true');
    [14, 26, 20, 34, 18, 30, 22, 16, 28, 12].forEach(function (h) {
      var bar = document.createElement('span');
      bar.className = 'beat-cover-bar';
      bar.style.height = h + 'px';
      bars.appendChild(bar);
    });

    cover.appendChild(coverBrand);
    cover.appendChild(bars);

    var body = document.createElement('div');
    body.className = 'beat-card-body';

    var title = document.createElement('h3');
    title.className = 'beat-card-title';
    title.textContent = beat.title;

    var meta = document.createElement('div');
    meta.className = 'beat-card-meta';
    meta.textContent = beat.genre + ' · ' + beat.bpm + ' BPM · ' + beat.key;

    var audio = document.createElement('audio');
    audio.className = 'beat-audio';
    audio.controls = true;
    audio.preload = 'none';
    audio.setAttribute('data-beat-audio', beat.id);

    var fallbackUrl = getPreviewWavBlobUrl(beat);
    if (beat.audioUrl) {
      audio.src = beat.audioUrl;
      audio.addEventListener('error', function () {
        if (audio.src !== fallbackUrl) {
          audio.src = fallbackUrl;
        }
      });
    } else {
      audio.src = fallbackUrl;
    }

    audio.addEventListener('play', function () {
      pauseOtherAudio(audio);
    });
    audio.addEventListener('pause', function () {
      card.classList.remove('is-playing');
    });
    audio.addEventListener('ended', function () {
      card.classList.remove('is-playing');
    });

    var actions = document.createElement('div');
    actions.className = 'beat-card-actions';

    if (compactHomeMode) {
      var catalogBtn = document.createElement('a');
      catalogBtn.href = beatsPageUrl;
      catalogBtn.className = 'btn btn-secondary btn-sm';
      catalogBtn.textContent = t.homeLicenseBtn;

      var stationHomeBtn = document.createElement('a');
      stationHomeBtn.href = stationBase;
      stationHomeBtn.className = 'btn btn-ghost btn-sm';
      stationHomeBtn.textContent = t.writeStationBtn;

      actions.appendChild(catalogBtn);
      actions.appendChild(stationHomeBtn);
    } else {
      var mp3Btn = document.createElement('button');
      mp3Btn.type = 'button';
      mp3Btn.className = 'btn btn-primary btn-sm';
      mp3Btn.textContent = t.downloadMp3Btn;
      mp3Btn.addEventListener('click', function () {
        openMp3Modal(beat, audio.currentSrc || beat.audioUrl || fallbackUrl);
      });

      var licenseBtn = document.createElement('a');
      licenseBtn.className = 'btn btn-secondary btn-sm';
      licenseBtn.target = '_blank';
      licenseBtn.rel = 'noopener noreferrer';
      licenseBtn.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(
        t.waLicensePrefix + beat.title
      );
      licenseBtn.textContent = t.wavTrackoutBtn;

      var stationBtn = document.createElement('a');
      stationBtn.href = stationBase;
      stationBtn.className = 'btn btn-ghost btn-sm';
      stationBtn.textContent = t.writeStationBtn;

      actions.appendChild(mp3Btn);
      actions.appendChild(licenseBtn);
      actions.appendChild(stationBtn);
    }

    body.appendChild(title);
    body.appendChild(meta);
    body.appendChild(audio);
    body.appendChild(actions);

    card.appendChild(cover);
    card.appendChild(body);
    return card;
  }

  function createBeatRow(beat) {
    var row = document.createElement('article');
    row.className = 'beat-row';
    row.setAttribute('data-beat-id', beat.id);

    var vizBtn = document.createElement('button');
    vizBtn.type = 'button';
    vizBtn.className = 'beat-viz-btn';
    vizBtn.setAttribute('aria-pressed', 'false');
    vizBtn.setAttribute('aria-label', t.playAria + beat.title);
    vizBtn.setAttribute('data-beat-title', beat.title);

    var vizBars = document.createElement('div');
    vizBars.className = 'beat-viz-bars';
    vizBars.setAttribute('aria-hidden', 'true');
    for (var b = 0; b < 7; b++) {
      var vizBar = document.createElement('span');
      vizBar.className = 'beat-viz-bar';
      vizBars.appendChild(vizBar);
    }
    vizBtn.appendChild(vizBars);

    var info = document.createElement('div');
    info.className = 'beat-row-info';

    var title = document.createElement('h2');
    title.className = 'beat-row-title';
    title.textContent = beat.title;

    var meta = document.createElement('div');
    meta.className = 'beat-row-meta';
    var metaText = beat.genre + ' · ' + beat.bpm + ' BPM · ' + beat.key;
    if (beat.producer && beat.producer.trim().toUpperCase() !== 'TRK PRO') {
      metaText += ' · ' + beat.producer.trim();
    }
    meta.textContent = metaText;

    info.appendChild(title);
    info.appendChild(meta);

    var playerWrap = document.createElement('div');
    playerWrap.className = 'beat-row-player';

    var audio = document.createElement('audio');
    audio.className = 'beat-audio';
    audio.controls = true;
    audio.preload = 'none';
    audio.setAttribute('data-beat-audio', beat.id);

    var fallbackUrl = getPreviewWavBlobUrl(beat);
    if (beat.audioUrl) {
      audio.src = beat.audioUrl;
      audio.addEventListener('error', function () {
        if (audio.src !== fallbackUrl) {
          audio.src = fallbackUrl;
        }
      });
    } else {
      audio.src = fallbackUrl;
    }

    function syncRowState(playing) {
      row.classList.toggle('is-playing', playing);
      vizBtn.setAttribute('aria-pressed', String(playing));
      vizBtn.setAttribute('aria-label', (playing ? t.pauseAria : t.playAria) + beat.title);
    }

    audio.addEventListener('play', function () {
      pauseOtherAudio(audio);
      syncRowState(true);
    });
    audio.addEventListener('pause', function () {
      syncRowState(false);
    });
    audio.addEventListener('ended', function () {
      syncRowState(false);
    });

    vizBtn.addEventListener('click', function () {
      if (audio.paused) {
        var playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {});
        }
      } else {
        audio.pause();
      }
    });

    playerWrap.appendChild(audio);

    var actions = document.createElement('div');
    actions.className = 'beat-row-actions';

    var mp3Btn = document.createElement('button');
    mp3Btn.type = 'button';
    mp3Btn.className = 'btn btn-primary btn-sm';
    mp3Btn.textContent = t.downloadMp3Btn;
    mp3Btn.addEventListener('click', function () {
      openMp3Modal(beat, audio.currentSrc || beat.audioUrl || fallbackUrl);
    });

    var licenseBtn = document.createElement('a');
    licenseBtn.className = 'btn btn-secondary btn-sm';
    licenseBtn.target = '_blank';
    licenseBtn.rel = 'noopener noreferrer';
    licenseBtn.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(
      t.waLicensePrefix + beat.title
    );
    licenseBtn.textContent = t.rowWavBtn;
    licenseBtn.setAttribute('aria-label', t.wavTrackoutBtn + ' — ' + beat.title);
    licenseBtn.title = t.wavTrackoutBtn;

    var stationBtn = document.createElement('a');
    stationBtn.href = stationBase;
    stationBtn.className = 'btn btn-ghost btn-sm';
    stationBtn.textContent = t.rowStationBtn;
    stationBtn.setAttribute('aria-label', t.writeStationBtn + ' — ' + beat.title);
    stationBtn.title = t.writeStationBtn;

    actions.appendChild(mp3Btn);
    actions.appendChild(licenseBtn);
    actions.appendChild(stationBtn);

    row.appendChild(vizBtn);
    row.appendChild(info);
    row.appendChild(playerWrap);
    row.appendChild(actions);
    return row;
  }

  function renderDynamicGenres() {
    var genreContainer = document.querySelector('[data-dynamic-genres]');
    if (!genreContainer) return;

    var seen = {};
    var genres = [];
    allBeats.forEach(function (beat) {
      var key = beat.genre.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        genres.push(beat.genre);
      }
    });

    genreContainer.innerHTML = '';

    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'filter-tab is-active';
    allBtn.setAttribute('data-beat-genre', 'all');
    allBtn.setAttribute('aria-pressed', 'true');
    allBtn.textContent = t.allGenres;
    genreContainer.appendChild(allBtn);

    genres.forEach(function (genreName) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-tab';
      btn.setAttribute('data-beat-genre', genreName);
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = genreName;
      genreContainer.appendChild(btn);
    });

    genreContainer.querySelectorAll('[data-beat-genre]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeGenre = btn.getAttribute('data-beat-genre') || 'all';
        genreContainer.querySelectorAll('[data-beat-genre]').forEach(function (other) {
          other.classList.remove('is-active');
          other.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
        renderCatalog();
      });
    });
  }

  function matchesBpmRange(bpm) {
    if (bpmRange === 'all') return true;
    if (bpmRange === 'slow') return bpm < 100;
    if (bpmRange === 'mid') return bpm >= 100 && bpm <= 125;
    if (bpmRange === 'fast') return bpm > 125;
    return true;
  }

  function renderCatalog() {
    if (!catalogGrid) return;

    var filtered = allBeats.filter(function (beat) {
      var genreMatch = activeGenre === 'all' || beat.genre.toLowerCase() === activeGenre.toLowerCase();
      var q = searchQuery.toLowerCase();
      var searchMatch = !q ||
        beat.title.toLowerCase().includes(q) ||
        beat.genre.toLowerCase().includes(q) ||
        beat.producer.toLowerCase().includes(q) ||
        beat.key.toLowerCase().includes(q) ||
        String(beat.bpm).includes(q);
      return genreMatch && searchMatch && matchesBpmRange(beat.bpm);
    });

    catalogGrid.innerHTML = '';

    if (!filtered.length) {
      var empty = document.createElement('div');
      empty.className = 'surface-card';
      empty.style.gridColumn = '1 / -1';
      empty.innerHTML = '<h3>' + t.emptyTitle + '</h3><p class="card-desc">' + t.emptyDesc + '</p>';
      catalogGrid.appendChild(empty);
      return;
    }

    filtered.forEach(function (beat) {
      catalogGrid.appendChild(createBeatRow(beat));
    });
  }

  function renderLatestOnHome() {
    if (!latestGrid) return;
    latestGrid.innerHTML = '';
    allBeats.slice(0, 4).forEach(function (beat) {
      latestGrid.appendChild(createBeatCard(beat, true));
    });
  }

  function bindCatalogFilters() {
    var searchInput = document.querySelector('[data-beat-search]');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = searchInput.value.trim();
        renderCatalog();
      });
    }

    var bpmSelect = document.querySelector('[data-beat-bpm-range]');
    if (bpmSelect) {
      bpmSelect.addEventListener('change', function () {
        bpmRange = bpmSelect.value;
        renderCatalog();
      });
    }
  }

  function initWithBeats(rawList) {
    allBeats = (Array.isArray(rawList) && rawList.length ? rawList : FALLBACK_BEATS).map(normalizeBeat);
    if (latestGrid) {
      renderLatestOnHome();
    }
    if (catalogGrid) {
      renderDynamicGenres();
      bindCatalogFilters();
      renderCatalog();
    }
  }

  fetch(jsonUrl)
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (data) {
      var list = Array.isArray(data) ? data : (data && Array.isArray(data.beats) ? data.beats : []);
      initWithBeats(list);
    })
    .catch(function () {
      initWithBeats(FALLBACK_BEATS);
    });
})();
