/**
 * TRK PRO — Reactive Audio Visualizer & Social Clip Generator
 * Canvas + Web Audio API (AnalyserNode) · 100% Client-Side
 */
(function () {
  'use strict';

  var SITE_LINK = 'https://haraldbranje.github.io/trkpro/';
  var DEFAULT_BG = '../assets/img/beatstation-pads.jpg';
  var CATALOG_JSON = '../beatstation/beats.json';

  var FALLBACK_BEATS = [
    { id: 'trk-001', title: 'Noche en el Studio', genre: 'Trap', bpm: 140, key: 'F#m', audioUrl: './beats/noche-en-el-studio.mp3' },
    { id: 'trk-002', title: 'Código Urbano', genre: 'Reggaetón', bpm: 94, key: 'Cm', audioUrl: './beats/codigo-urbano.mp3' },
    { id: 'trk-003', title: 'Cinta Analógica', genre: 'Boom Bap', bpm: 88, key: 'Dm', audioUrl: './beats/cinta-analogica.mp3' },
    { id: 'trk-004', title: 'Subgrave 808', genre: 'Drill', bpm: 144, key: 'Gm', audioUrl: './beats/subgrave-808.mp3' }
  ];

  /* DOM references */
  var cardEl = document.getElementById('vz-card');
  var cardBgEl = document.getElementById('vz-card-bg');
  var canvasEl = document.getElementById('vz-canvas');
  var ctx = canvasEl.getContext('2d');

  var displayTitle = document.getElementById('vz-display-title');
  var displayMeta = document.getElementById('vz-display-meta');
  var displayNote = document.getElementById('vz-display-note');

  var ratioBtns = document.querySelectorAll('[data-ratio-btn]');
  var safeToggleBtn = document.getElementById('vz-safe-toggle');
  var cleanToggleBtn = document.getElementById('vz-clean-toggle');

  var catalogSelect = document.getElementById('vz-catalog-select');
  var audioUpload = document.getElementById('vz-audio-upload');
  var audioStatus = document.getElementById('vz-audio-status');
  var audioEl = document.getElementById('vz-audio');
  var playBtn = document.getElementById('vz-play-btn');
  var progressInput = document.getElementById('vz-progress');
  var timeLabel = document.getElementById('vz-time');
  var muteBtn = document.getElementById('vz-mute-btn');
  var volumeInput = document.getElementById('vz-volume');
  var volumeLabel = document.getElementById('vz-volume-label');

  var bgUpload = document.getElementById('vz-bg-upload');
  var bgResetBtn = document.getElementById('vz-bg-reset');
  var bgPresetBtns = document.querySelectorAll('[data-bg-preset]');

  var inputTitle = document.getElementById('vz-input-title');
  var inputGenre = document.getElementById('vz-input-genre');
  var inputBpm = document.getElementById('vz-input-bpm');
  var inputKey = document.getElementById('vz-input-key');
  var inputNote = document.getElementById('vz-input-note');

  var socialDesc = document.getElementById('vz-social-desc');
  var copyDescBtn = document.getElementById('vz-copy-desc');
  var toastEl = document.getElementById('vz-toast');

  /* State */
  var catalogBeats = [];
  var blobCache = {};
  var uploadedAudioObjectUrl = null;
  var uploadedBgObjectUrl = null;
  var currentBeatObj = FALLBACK_BEATS[0];
  var currentRatio = '9:16';
  var safeZoneActive = false;
  var cleanModeActive = false;
  var descManuallyEdited = false;
  var isSeeking = false;
  var lastVolume = 0.85;
  var toastTimer = null;

  /* Web Audio API state */
  var audioCtx = null;
  var analyser = null;
  var sourceNode = null;
  var freqData = null;
  var barCount = 36;
  var barHeights = new Float32Array(barCount);
  var peakCaps = new Float32Array(barCount);
  var peakHoldTimers = new Float32Array(barCount);
  var idlePhase = 0;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* ========================================================================
     Social Description Generator
     ======================================================================== */
  function toHashtagToken(str) {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join('');
  }

  function buildSocialDescription() {
    var title = inputTitle.value.trim() || 'Sin título';
    var genre = inputGenre.value.trim() || 'Urbano';
    var bpm = inputBpm.value.trim() || '120';
    var key = inputKey.value.trim() || 'Cm';
    var note = inputNote.value.trim() || 'Disponible en catálogo';

    var genreTag = toHashtagToken(genre) || 'Beat';
    var titleTag = toHashtagToken(title) || 'Instrumental';

    return [
      SITE_LINK,
      '',
      title,
      genre + ' · ' + bpm + ' BPM · ' + key,
      note,
      '',
      'Escucha, escribe tus versos y descarga maquetas en TRK PRO // Lab & Beat Station.',
      '',
      '#TRKPRO #BeatsChile #Instrumental' + genreTag + ' #' + titleTag
    ].join('\n');
  }

  function syncCardAndDescription(forceDesc) {
    var title = inputTitle.value.trim() || 'Sin título';
    var genre = inputGenre.value.trim() || 'Urbano';
    var bpm = inputBpm.value.trim() || '120';
    var key = inputKey.value.trim() || 'Cm';
    var note = inputNote.value.trim() || 'Disponible en catálogo';

    displayTitle.textContent = title;
    displayMeta.textContent = genre + ' · ' + bpm + ' BPM · ' + key;
    displayNote.textContent = note;

    if (forceDesc || !descManuallyEdited) {
      socialDesc.value = buildSocialDescription();
    }
  }

  [inputTitle, inputGenre, inputBpm, inputKey, inputNote].forEach(function (el) {
    el.addEventListener('input', function () {
      descManuallyEdited = false;
      syncCardAndDescription(true);
    });
  });

  socialDesc.addEventListener('input', function () {
    descManuallyEdited = true;
  });

  copyDescBtn.addEventListener('click', function () {
    var text = socialDesc.value;
    function done() {
      var orig = copyDescBtn.textContent;
      copyDescBtn.textContent = '¡Copiado!';
      copyDescBtn.disabled = true;
      showToast('Descripción copiada');
      setTimeout(function () {
        copyDescBtn.textContent = orig;
        copyDescBtn.disabled = false;
      }, 1700);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        socialDesc.select();
        document.execCommand('copy');
        done();
      });
    } else {
      socialDesc.select();
      document.execCommand('copy');
      done();
    }
  });

  /* ========================================================================
     Format Selector, Safe Zones & Clean Mode
     ======================================================================== */
  function setRatio(ratio) {
    currentRatio = ratio;
    cardEl.setAttribute('data-ratio', ratio);
    ratioBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-ratio-btn') === ratio;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    resizeCanvas();
  }

  ratioBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setRatio(btn.getAttribute('data-ratio-btn'));
    });
  });

  function setSafeZone(active) {
    safeZoneActive = Boolean(active);
    cardEl.classList.toggle('show-safe-zone', safeZoneActive && !cleanModeActive);
    safeToggleBtn.classList.toggle('is-active', safeZoneActive);
    safeToggleBtn.setAttribute('aria-pressed', String(safeZoneActive));
    safeToggleBtn.textContent = safeZoneActive ? 'Ocultar guía Safe Zone' : 'Mostrar guía Safe Zone';
  }

  safeToggleBtn.addEventListener('click', function () {
    setSafeZone(!safeZoneActive);
  });

  function setCleanMode(active) {
    cleanModeActive = Boolean(active);
    document.body.classList.toggle('is-clean-mode', cleanModeActive);
    if (cleanModeActive) {
      cardEl.classList.remove('show-safe-zone');
      showToast('Modo Limpio activo · Pulsa H o Esc para salir');
    } else if (safeZoneActive) {
      cardEl.classList.add('show-safe-zone');
    }
    setTimeout(resizeCanvas, 20);
  }

  cleanToggleBtn.addEventListener('click', function () {
    setCleanMode(!cleanModeActive);
  });

  document.addEventListener('keydown', function (event) {
    var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select';

    if (event.key === 'Escape' && cleanModeActive) {
      setCleanMode(false);
      return;
    }

    if (typing) return;

    if (event.key === 'h' || event.key === 'H') {
      event.preventDefault();
      setCleanMode(!cleanModeActive);
    } else if (event.code === 'Space' && tag !== 'button') {
      event.preventDefault();
      togglePlayPause();
    }
  });

  /* ========================================================================
     Background Image Upload & Presets
     ======================================================================== */
  bgPresetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = btn.getAttribute('data-bg-preset');
      cardBgEl.src = src;
      bgPresetBtns.forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
    });
  });

  bgUpload.addEventListener('change', function () {
    var file = bgUpload.files && bgUpload.files[0];
    if (!file) return;
    if (uploadedBgObjectUrl) URL.revokeObjectURL(uploadedBgObjectUrl);
    uploadedBgObjectUrl = URL.createObjectURL(file);
    cardBgEl.src = uploadedBgObjectUrl;
    bgPresetBtns.forEach(function (b) { b.classList.remove('is-active'); });
    showToast('Imagen de fondo cargada');
  });

  bgResetBtn.addEventListener('click', function () {
    if (uploadedBgObjectUrl) {
      URL.revokeObjectURL(uploadedBgObjectUrl);
      uploadedBgObjectUrl = null;
    }
    bgUpload.value = '';
    cardBgEl.src = DEFAULT_BG;
    bgPresetBtns.forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-bg-preset') === DEFAULT_BG);
    });
  });

  /* ========================================================================
     In-Browser Fallback Studio Beat (when MP3 file isn't hosted locally)
     ======================================================================== */
  function getPreviewWavUrl(beat) {
    var cacheKey = (beat.id || beat.title) + '_' + (beat.bpm || 120) + '_' + (beat.key || 'C');
    if (blobCache[cacheKey]) return blobCache[cacheKey];

    var sampleRate = 22050;
    var bpm = Number(beat.bpm) || 120;
    var beatSec = 60 / bpm;
    var durationSec = Math.max(8, Math.round(beatSec * 16));
    var numSamples = sampleRate * durationSec;
    var buffer = new ArrayBuffer(44 + numSamples * 2);
    var view = new DataView(buffer);

    function writeStr(off, s) {
      for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    var rootMap = { C: 65.41, D: 73.42, E: 82.41, F: 87.31, G: 98.0, A: 110.0, B: 123.47 };
    var rootLetter = String(beat.key || 'C').charAt(0).toUpperCase();
    var rootFreq = rootMap[rootLetter] || 65.41;

    for (var i = 0; i < numSamples; i++) {
      var time = i / sampleRate;
      var beatPos = (time % beatSec) / beatSec;
      var halfPos = (time % (beatSec / 2)) / (beatSec / 2);
      var barBeat = Math.floor(time / beatSec) % 4;

      var kick = 0;
      if (barBeat === 0 || (barBeat === 2 && beatPos < 0.7)) {
        var ke = Math.exp(-beatPos * 10);
        kick = Math.sin(2 * Math.PI * (120 * Math.exp(-beatPos * 18) + 42) * time) * ke * 0.65;
      }

      var snare = 0;
      if (barBeat === 1 || barBeat === 3) {
        var se = Math.exp(-beatPos * 15);
        snare = ((Math.sin(time * 880) * 0.4 + (Math.random() * 2 - 1) * 0.6) * se) * 0.3;
      }

      var hat = ((Math.random() * 2 - 1) * Math.exp(-halfPos * 28)) * 0.1;
      var sub = Math.sin(2 * Math.PI * rootFreq * time) * 0.28 * (1 - beatPos * 0.35);
      var chord = (Math.sin(2 * Math.PI * rootFreq * 3 * time) * 0.08 + Math.sin(2 * Math.PI * rootFreq * 3.55 * time) * 0.05);

      var sample = Math.max(-0.95, Math.min(0.95, kick + snare + hat + sub + chord));
      view.setInt16(44 + i * 2, sample * 32767, true);
    }

    var blob = new Blob([buffer], { type: 'audio/wav' });
    var url = URL.createObjectURL(blob);
    blobCache[cacheKey] = url;
    return url;
  }

  /* ========================================================================
     Audio Loading, Catalog Sync & Transport Controls
     ======================================================================== */
  function resolveBeatAudio(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (trimmed.indexOf('./beats/') === 0) {
      return '../beatstation/beats/' + trimmed.slice('./beats/'.length);
    }
    return trimmed;
  }

  function loadCatalogBeat(beat) {
    currentBeatObj = beat;
    inputTitle.value = beat.title || 'Instrumental';
    inputGenre.value = beat.genre || beat.style || 'Urbano';
    inputBpm.value = beat.bpm || 120;
    inputKey.value = beat.key || 'Cm';
    descManuallyEdited = false;
    syncCardAndDescription(true);

    var resolved = resolveBeatAudio(beat.audioUrl || beat.url || beat.file || '');
    var fallback = getPreviewWavUrl(beat);

    audioEl.pause();
    audioEl.currentTime = 0;
    progressInput.value = 0;
    timeLabel.textContent = '0:00';
    playBtn.textContent = 'Reproducir';

    audioEl.onerror = function () {
      if (audioEl.src !== fallback) {
        audioEl.src = fallback;
        audioStatus.textContent = 'Vista previa sintética · ' + beat.title;
      }
    };

    if (resolved) {
      audioEl.src = resolved;
      audioStatus.textContent = 'Catálogo · ' + beat.title;
    } else {
      audioEl.src = fallback;
      audioStatus.textContent = 'Vista previa sintética · ' + beat.title;
    }
  }

  function populateCatalogSelect(list) {
    catalogBeats = list;
    catalogSelect.innerHTML = '';

    list.forEach(function (beat, idx) {
      var opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = beat.title + ' — ' + (beat.genre || 'Urbano') + ' · ' + (beat.bpm || 120) + ' BPM';
      catalogSelect.appendChild(opt);
    });

    if (list.length) {
      loadCatalogBeat(list[0]);
    }
  }

  catalogSelect.addEventListener('change', function () {
    var idx = Number(catalogSelect.value);
    if (catalogBeats[idx]) {
      loadCatalogBeat(catalogBeats[idx]);
    }
  });

  audioUpload.addEventListener('change', function () {
    var file = audioUpload.files && audioUpload.files[0];
    if (!file) return;
    if (uploadedAudioObjectUrl) URL.revokeObjectURL(uploadedAudioObjectUrl);
    uploadedAudioObjectUrl = URL.createObjectURL(file);

    audioEl.pause();
    audioEl.onerror = null;
    audioEl.src = uploadedAudioObjectUrl;
    audioEl.currentTime = 0;
    progressInput.value = 0;
    timeLabel.textContent = '0:00';
    playBtn.textContent = 'Reproducir';

    var cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
    if (cleanName) {
      inputTitle.value = cleanName;
      descManuallyEdited = false;
      syncCardAndDescription(true);
    }

    audioStatus.textContent = 'Local · ' + file.name;
    showToast('Audio cargado correctamente');
  });

  /* Lazy Web Audio API setup */
  function ensureAudioGraph() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return;
    }
    var AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    try {
      audioCtx = new AudioContextCtor();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      sourceNode = audioCtx.createMediaElementSource(audioEl);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch (_err) {
      analyser = null;
    }
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  function togglePlayPause() {
    if (audioEl.paused) {
      ensureAudioGraph();
      var p = audioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          audioEl.src = getPreviewWavUrl(currentBeatObj);
          audioEl.play().catch(function () {});
        });
      }
    } else {
      audioEl.pause();
    }
  }

  playBtn.addEventListener('click', togglePlayPause);

  audioEl.addEventListener('play', function () {
    playBtn.textContent = 'Pausar';
  });

  audioEl.addEventListener('pause', function () {
    playBtn.textContent = 'Reproducir';
  });

  audioEl.addEventListener('ended', function () {
    playBtn.textContent = 'Reproducir';
  });

  audioEl.addEventListener('timeupdate', function () {
    if (!isSeeking && isFinite(audioEl.duration) && audioEl.duration > 0) {
      progressInput.value = String((audioEl.currentTime / audioEl.duration) * 100);
    }
    timeLabel.textContent = formatTime(audioEl.currentTime);
  });

  progressInput.addEventListener('input', function () {
    isSeeking = true;
    if (isFinite(audioEl.duration) && audioEl.duration > 0) {
      audioEl.currentTime = (Number(progressInput.value) / 100) * audioEl.duration;
    }
  });

  progressInput.addEventListener('change', function () {
    isSeeking = false;
  });

  audioEl.volume = lastVolume;
  volumeInput.addEventListener('input', function () {
    var vol = Number(volumeInput.value);
    audioEl.volume = vol;
    audioEl.muted = vol === 0;
    if (vol > 0) lastVolume = vol;
    volumeLabel.textContent = Math.round(vol * 100) + '%';
    muteBtn.setAttribute('aria-pressed', String(audioEl.muted));
  });

  muteBtn.addEventListener('click', function () {
    if (audioEl.muted || audioEl.volume === 0) {
      audioEl.muted = false;
      audioEl.volume = lastVolume || 0.85;
      volumeInput.value = String(audioEl.volume);
    } else {
      audioEl.muted = true;
      volumeInput.value = '0';
    }
    volumeLabel.textContent = Math.round(Number(volumeInput.value) * 100) + '%';
    muteBtn.setAttribute('aria-pressed', String(audioEl.muted));
  });

  /* ========================================================================
     Canvas Reactive Visualizer (Rounded White Bars + #FF0000 Peak Caps)
     ======================================================================== */
  function resizeCanvas() {
    var rect = canvasEl.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = Math.max(120, Math.round(rect.width * dpr));
    var height = Math.max(80, Math.round(rect.height * dpr));
    if (canvasEl.width !== width || canvasEl.height !== height) {
      canvasEl.width = width;
      canvasEl.height = height;
    }
  }

  function drawRoundedRect(x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }

  function renderFrame() {
    resizeCanvas();

    var w = canvasEl.width;
    var h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    var isPlaying = !audioEl.paused && !audioEl.ended;
    var hasAnalyser = Boolean(analyser && freqData && isPlaying);
    if (hasAnalyser) {
      analyser.getByteFrequencyData(freqData);
    }

    idlePhase += isPlaying ? 0.09 : 0.025;

    var count = currentRatio === '16:9' ? 36 : currentRatio === '1:1' ? 30 : 24;
    if (count !== barCount) {
      barCount = count;
    }

    var gap = w * (currentRatio === '16:9' ? 0.011 : 0.015);
    var totalGap = gap * (barCount - 1);
    var barWidth = Math.max(3, (w - totalGap) / barCount);
    var maxBarHeight = h * 0.86;
    var baseline = h * 0.92;
    var capHeight = Math.max(3, barWidth * 0.42);

    var hasSignal = false;
    if (hasAnalyser) {
      for (var check = 0; check < freqData.length; check++) {
        if (freqData[check] > 2) {
          hasSignal = true;
          break;
        }
      }
    }

    for (var i = 0; i < barCount; i++) {
      var target = 0.08;
      var normPos = i / (barCount - 1);
      var centerWeight = 0.55 + 0.45 * Math.sin(normPos * Math.PI);

      if (hasAnalyser && hasSignal) {
        /* Map lower & mid musical bins organically across the symmetric bar array */
        var mirror = Math.abs(normPos * 2 - 1);
        var binIndex = Math.min(
          freqData.length - 1,
          Math.floor(Math.pow(mirror, 1.35) * (freqData.length * 0.62))
        );
        var raw = freqData[binIndex] / 255;
        target = Math.max(0.06, Math.min(1, raw * 1.12 * centerWeight));
      } else if (isPlaying) {
        var wave = Math.sin(idlePhase * 1.9 + i * 0.48) * 0.35 + Math.cos(idlePhase * 1.2 - i * 0.3) * 0.25 + 0.45;
        target = Math.max(0.08, Math.min(0.92, wave * centerWeight));
      } else {
        var idle = (Math.sin(idlePhase + i * 0.45) * 0.5 + 0.5) * 0.14 + 0.08;
        target = idle * centerWeight + 0.04;
      }

      /* Smooth attack / decay */
      var lerp = target > barHeights[i] ? 0.38 : 0.14;
      barHeights[i] += (target - barHeights[i]) * lerp;

      /* Peak hold dot/cap decay */
      if (barHeights[i] >= peakCaps[i]) {
        peakCaps[i] = barHeights[i];
        peakHoldTimers[i] = 18;
      } else if (peakHoldTimers[i] > 0) {
        peakHoldTimers[i] -= 1;
      } else {
        peakCaps[i] = Math.max(barHeights[i], peakCaps[i] - 0.012);
      }

      var x = i * (barWidth + gap);
      var bh = Math.max(barWidth, barHeights[i] * maxBarHeight);
      var y = baseline - bh;

      /* White rounded bar */
      ctx.fillStyle = isPlaying ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.62)';
      drawRoundedRect(x, y, barWidth, bh, barWidth / 2);

      /* Pure Red (#FF0000) peak cap above bar */
      var capY = Math.max(2, baseline - peakCaps[i] * maxBarHeight - capHeight - Math.max(3, barWidth * 0.25));
      ctx.fillStyle = i === Math.floor(barCount / 2) || peakCaps[i] > 0.22 ? '#FF0000' : 'rgba(255, 0, 0, 0.85)';
      drawRoundedRect(x, capY, barWidth, capHeight, capHeight / 2);
    }

    requestAnimationFrame(renderFrame);
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  window.addEventListener('resize', resizeCanvas);
  syncCardAndDescription(true);

  fetch(CATALOG_JSON)
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (data) {
      var list = Array.isArray(data) ? data : (data && Array.isArray(data.beats) ? data.beats : []);
      populateCatalogSelect(list.length ? list : FALLBACK_BEATS);
    })
    .catch(function () {
      populateCatalogSelect(FALLBACK_BEATS);
    });

  resizeCanvas();
  requestAnimationFrame(renderFrame);
})();
